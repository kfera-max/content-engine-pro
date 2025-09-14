import { Env } from './_supabase';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetAt: number;
  };
}

// In-memory rate limit store (in production, use Cloudflare KV or Durable Objects)
const rateLimitStore: RateLimitStore = {};

// Clean up expired entries on each request (passive cleanup)
function cleanupExpiredEntries() {
  const now = Date.now();
  Object.keys(rateLimitStore).forEach(key => {
    if (rateLimitStore[key].resetAt < now) {
      delete rateLimitStore[key];
    }
  });
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // Clean up expired entries periodically (passive cleanup)
  cleanupExpiredEntries();

  // Add security headers to all responses
  const securityHeaders = {
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': getCSP(env),
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
  };

  // Skip rate limiting for health checks and static assets
  if (url.pathname === '/api/monitor/health' ||
      url.pathname.startsWith('/assets/') ||
      url.pathname.startsWith('/static/')) {
    const response = await next();
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    return response;
  }

  // Apply rate limiting
  const rateLimitResult = await applyRateLimit(request, env);

  if (!rateLimitResult.allowed) {
    return new Response(JSON.stringify({
      error: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please try again later.',
      retryAfter: rateLimitResult.retryAfter
    }), {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': rateLimitResult.retryAfter.toString(),
        'X-RateLimit-Limit': rateLimitResult.limit.toString(),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': rateLimitResult.resetAt.toString(),
        ...securityHeaders
      }
    });
  }

  // Add rate limit headers to response
  const response = await next();

  response.headers.set('X-RateLimit-Limit', rateLimitResult.limit.toString());
  response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
  response.headers.set('X-RateLimit-Reset', rateLimitResult.resetAt.toString());

  // Add security headers
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  // Add CORS headers for API routes
  if (url.pathname.startsWith('/api/')) {
    const origin = request.headers.get('Origin');
    const allowedOrigins = (env.ALLOWED_ORIGINS || 'http://localhost:3200').split(',');

    if (origin && (allowedOrigins.includes(origin) || allowedOrigins.includes('*'))) {
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      response.headers.set('Access-Control-Allow-Credentials', 'true');
      response.headers.set('Access-Control-Max-Age', '86400');
    }
  }

  // Log request for monitoring
  if (env.ENABLE_REQUEST_LOGGING === 'true') {
    logRequest(request, response.status, env);
  }

  return response;
};

// Apply rate limiting logic
async function applyRateLimit(request: Request, env: Env): Promise<{
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfter: number;
}> {
  const url = new URL(request.url);
  const clientId = getClientIdentifier(request);

  // Determine rate limit based on endpoint
  let limit = 100; // Default: 100 requests per minute
  let window = 60000; // 1 minute in milliseconds

  // Different limits for different endpoints
  if (url.pathname.startsWith('/api/ai/')) {
    limit = 20; // AI endpoints: 20 per minute
  } else if (url.pathname.startsWith('/api/admin/')) {
    limit = 50; // Admin endpoints: 50 per minute
  } else if (url.pathname.startsWith('/api/auth/')) {
    limit = 10; // Auth endpoints: 10 per minute (stricter for security)
  } else if (url.pathname.startsWith('/api/webhooks/')) {
    limit = 200; // Webhook endpoints: 200 per minute
  }

  // Override with env config if available
  if (env.RATE_LIMIT_PER_MINUTE) {
    limit = parseInt(env.RATE_LIMIT_PER_MINUTE);
  }

  const now = Date.now();
  const key = `${clientId}:${url.pathname}`;
  const resetAt = now + window;

  // Get or create rate limit entry
  if (!rateLimitStore[key] || rateLimitStore[key].resetAt < now) {
    rateLimitStore[key] = {
      count: 0,
      resetAt
    };
  }

  const entry = rateLimitStore[key];
  entry.count++;

  const remaining = Math.max(0, limit - entry.count);
  const allowed = entry.count <= limit;
  const retryAfter = allowed ? 0 : Math.ceil((entry.resetAt - now) / 1000);

  return {
    allowed,
    limit,
    remaining,
    resetAt: entry.resetAt,
    retryAfter
  };
}

// Get client identifier for rate limiting
function getClientIdentifier(request: Request): string {
  // Try to get authenticated user ID from Authorization header
  const authHeader = request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    // In production, decode JWT to get user ID
    // For now, use a hash of the token
    return `user:${hashString(authHeader.substring(7))}`;
  }

  // Fall back to IP address
  const cfConnectingIp = request.headers.get('CF-Connecting-IP');
  const xForwardedFor = request.headers.get('X-Forwarded-For');
  const xRealIp = request.headers.get('X-Real-IP');

  const ip = cfConnectingIp ||
    xForwardedFor?.split(',')[0]?.trim() ||
    xRealIp ||
    'unknown';

  return `ip:${ip}`;
}

// Simple hash function for strings
function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

// Get Content Security Policy
function getCSP(env: Env): string {
  const isDevelopment = env.ENVIRONMENT === 'development';

  const directives = [
    `default-src 'self'`,
    `script-src 'self' ${isDevelopment ? "'unsafe-inline' 'unsafe-eval'" : ''} https://apis.google.com https://www.googletagmanager.com`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    `font-src 'self' https://fonts.gstatic.com`,
    `img-src 'self' data: https: blob:`,
    `connect-src 'self' https://*.supabase.co https://generativelanguage.googleapis.com https://aiplatform.googleapis.com wss://*.supabase.co`,
    `frame-src 'none'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    `upgrade-insecure-requests`
  ];

  return directives.join('; ');
}

// Log requests for monitoring
async function logRequest(request: Request, status: number, env: Env) {
  try {
    const url = new URL(request.url);
    const clientId = getClientIdentifier(request);

    // Log to console (in production, send to logging service)
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      method: request.method,
      path: url.pathname,
      status,
      clientId,
      userAgent: request.headers.get('User-Agent'),
      referer: request.headers.get('Referer')
    }));

    // Optionally store in database for analysis
    if (env.ENABLE_METRICS === 'true' && url.pathname.startsWith('/api/')) {
      // Store aggregate metrics (not individual requests for privacy)
      // This would be done asynchronously in production
    }
  } catch (error) {
    console.error('Logging error:', error);
  }
}
import { createClient } from '@supabase/supabase-js';
import type { Fetcher, KVNamespace } from '@cloudflare/workers-types';

// Environment variables type definition
export interface Env {
  // Supabase configuration
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;

  // API Keys
  GEMINI_API_KEY?: string;
  VITE_GEMINI_API_KEY?: string;

  // Workers bindings
  ASSETS: Fetcher;                    // Static assets fetcher
  ANALYTICS_KV?: KVNamespace;          // KV namespace for analytics

  // Environment variables
  BASE_URL?: string;                   // Base URL for internal calls
  GH_PAT?: string;                     // GitHub Personal Access Token
  CRON_SECRET?: string;                // Secret for cron job authentication
  NODE_ENV?: string;                   // Environment (production/development)

  // Optional configuration
  RATE_LIMIT_PER_MINUTE?: string;
  ALLOWED_ORIGINS?: string;
  ENABLE_REQUEST_LOGGING?: string;
  ENABLE_METRICS?: string;
  ENVIRONMENT?: string;
}

/**
 * Create Supabase client with anonymous key (for RLS-protected operations)
 * Used for user-facing operations where RLS policies apply
 */
export function supabaseAnon(env: Env) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: fetch.bind(globalThis)
    }
  });
}

/**
 * Create Supabase client with service role key (bypasses RLS)
 * Used for admin operations and system-level tasks
 * WARNING: Never expose this to client-side code
 */
export function supabaseAdmin(env: Env) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: fetch.bind(globalThis)
    }
  });
}

/**
 * Extract tenant ID from request headers or JWT
 */
export async function getTenantId(request: Request, env: Env): Promise<string | null> {
  // Check for tenant ID in headers
  const headerTenantId = request.headers.get('x-tenant-id');
  if (headerTenantId) return headerTenantId;

  // Check for JWT token and extract tenant_id from it
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);

    // Verify and decode JWT using Supabase
    const supabase = supabaseAnon(env);
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (!error && user) {
      // Check for tenant_id in user metadata
      return user.user_metadata?.tenant_id || user.id;
    }
  }

  // Default tenant for development
  return 'default';
}

/**
 * Verify admin permissions
 */
export async function verifyAdmin(request: Request, env: Env): Promise<boolean> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return false;

  const token = authHeader.substring(7);
  const supabase = supabaseAnon(env);
  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) return false;

  // Check for admin role in user metadata or app metadata
  return user.user_metadata?.role === 'admin' ||
         user.app_metadata?.role === 'admin' ||
         user.email?.endsWith('@admin.com'); // Fallback for testing
}
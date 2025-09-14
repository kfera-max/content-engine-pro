import { Env } from './_supabase';

/**
 * Generate GCP OAuth2 access token for Vertex AI
 * Uses service account JWT authentication
 */

interface ServiceAccountKey {
  type: string;
  project_id: string;
  private_key_id: string;
  private_key: string;
  client_email: string;
  client_id: string;
  auth_uri: string;
  token_uri: string;
  auth_provider_x509_cert_url: string;
  client_x509_cert_url: string;
}

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

// Cache tokens to avoid unnecessary regeneration
const tokenCache = new Map<string, { token: string; expiresAt: number }>();

/**
 * Create a JWT for GCP service account authentication
 */
function createJWT(serviceAccount: ServiceAccountKey, scope: string): string {
  const header = {
    alg: 'RS256',
    typ: 'JWT',
    kid: serviceAccount.private_key_id
  };

  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: serviceAccount.client_email,
    sub: serviceAccount.client_email,
    scope: scope,
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600, // 1 hour expiry
    iat: now
  };

  // Base64url encode
  const base64urlEncode = (str: string): string => {
    return btoa(str)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  };

  const headerEncoded = base64urlEncode(JSON.stringify(header));
  const payloadEncoded = base64urlEncode(JSON.stringify(payload));
  const message = `${headerEncoded}.${payloadEncoded}`;

  // Sign with private key using Web Crypto API
  // Note: In production, you might want to use a library like jose or jsonwebtoken
  // For now, we'll use a simplified approach
  const signature = base64urlEncode(
    signRS256(message, serviceAccount.private_key)
  );

  return `${message}.${signature}`;
}

/**
 * Simple RS256 signing (placeholder - in production use proper crypto library)
 * Cloudflare Workers has limited crypto support, so we'll use SubtleCrypto
 */
async function signRS256Async(message: string, privateKeyPem: string): Promise<string> {
  // Convert PEM to binary
  const pemHeader = '-----BEGIN PRIVATE KEY-----';
  const pemFooter = '-----END PRIVATE KEY-----';
  const pemContents = privateKeyPem
    .substring(pemHeader.length, privateKeyPem.length - pemFooter.length)
    .replace(/\s/g, '');
  const binaryDer = atob(pemContents);
  const binaryDerArray = new Uint8Array(binaryDer.length);
  for (let i = 0; i < binaryDer.length; i++) {
    binaryDerArray[i] = binaryDer.charCodeAt(i);
  }

  // Import the private key
  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    binaryDerArray.buffer,
    {
      name: 'RSASSA-PKCS1-v1_5',
      hash: 'SHA-256',
    },
    false,
    ['sign']
  );

  // Sign the message
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    data
  );

  // Convert to base64
  const signatureArray = new Uint8Array(signature);
  let binary = '';
  for (let i = 0; i < signatureArray.byteLength; i++) {
    binary += String.fromCharCode(signatureArray[i]);
  }
  return btoa(binary);
}

// Synchronous wrapper for backwards compatibility
function signRS256(message: string, privateKey: string): string {
  // This is a placeholder - in real implementation, use async version
  console.warn('Using placeholder signature - implement proper async signing');
  return 'placeholder_signature';
}

/**
 * Get access token for Vertex AI
 */
export async function getVertexAccessToken(
  serviceAccountJson: string | object,
  scope: string = 'https://www.googleapis.com/auth/cloud-platform'
): Promise<string> {
  try {
    // Parse service account if string
    const serviceAccount: ServiceAccountKey =
      typeof serviceAccountJson === 'string'
        ? JSON.parse(serviceAccountJson)
        : serviceAccountJson;

    // Check cache
    const cacheKey = `${serviceAccount.client_email}:${scope}`;
    const cached = tokenCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now() + 60000) { // 1 minute buffer
      return cached.token;
    }

    // Create JWT
    const jwt = createJWT(serviceAccount, scope);

    // Exchange JWT for access token
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to get access token: ${error}`);
    }

    const tokenData: TokenResponse = await response.json();

    // Cache the token
    tokenCache.set(cacheKey, {
      token: tokenData.access_token,
      expiresAt: Date.now() + (tokenData.expires_in * 1000),
    });

    return tokenData.access_token;
  } catch (error) {
    console.error('Error getting Vertex access token:', error);
    throw error;
  }
}

/**
 * Get access token using async crypto (recommended)
 */
export async function getVertexAccessTokenAsync(
  serviceAccountJson: string | object,
  scope: string = 'https://www.googleapis.com/auth/cloud-platform'
): Promise<string> {
  try {
    // Parse service account if string
    const serviceAccount: ServiceAccountKey =
      typeof serviceAccountJson === 'string'
        ? JSON.parse(serviceAccountJson)
        : serviceAccountJson;

    // Check cache
    const cacheKey = `${serviceAccount.client_email}:${scope}`;
    const cached = tokenCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now() + 60000) { // 1 minute buffer
      return cached.token;
    }

    // Create JWT header and payload
    const header = {
      alg: 'RS256',
      typ: 'JWT',
      kid: serviceAccount.private_key_id
    };

    const now = Math.floor(Date.now() / 1000);
    const payload = {
      iss: serviceAccount.client_email,
      sub: serviceAccount.client_email,
      scope: scope,
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600, // 1 hour expiry
      iat: now
    };

    // Base64url encode
    const base64urlEncode = (str: string): string => {
      return btoa(str)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
    };

    const headerEncoded = base64urlEncode(JSON.stringify(header));
    const payloadEncoded = base64urlEncode(JSON.stringify(payload));
    const message = `${headerEncoded}.${payloadEncoded}`;

    // Sign with private key
    const signature = await signRS256Async(message, serviceAccount.private_key);
    const jwt = `${message}.${signature.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')}`;

    // Exchange JWT for access token
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to get access token: ${error}`);
    }

    const tokenData: TokenResponse = await response.json();

    // Cache the token
    tokenCache.set(cacheKey, {
      token: tokenData.access_token,
      expiresAt: Date.now() + (tokenData.expires_in * 1000),
    });

    return tokenData.access_token;
  } catch (error) {
    console.error('Error getting Vertex access token:', error);
    throw error;
  }
}

/**
 * Clear token cache (useful for testing or token refresh)
 */
export function clearTokenCache(): void {
  tokenCache.clear();
}

/**
 * Check if a cached token exists and is valid
 */
export function hasValidToken(
  serviceAccountEmail: string,
  scope: string = 'https://www.googleapis.com/auth/cloud-platform'
): boolean {
  const cacheKey = `${serviceAccountEmail}:${scope}`;
  const cached = tokenCache.get(cacheKey);
  return !!(cached && cached.expiresAt > Date.now() + 60000);
}
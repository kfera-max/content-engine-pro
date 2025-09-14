import { Env } from './_supabase';

// Get Supabase configuration based on environment
export function supabaseEnv(env: Env) {
  const isPreview = (env.ENVIRONMENT || '').toLowerCase() === 'preview';

  return {
    url: isPreview ? env.SUPABASE_URL_SANDBOX : env.SUPABASE_URL,
    anon: isPreview ? env.SUPABASE_ANON_KEY_SANDBOX : env.SUPABASE_ANON_KEY,
    svc: isPreview ? env.SUPABASE_SERVICE_ROLE_KEY_SANDBOX : env.SUPABASE_SERVICE_ROLE_KEY
  };
}

// Check if running in preview/sandbox environment
export function isPreview(env: Env): boolean {
  return (env.ENVIRONMENT || '').toLowerCase() === 'preview';
}

// Check if running in production environment
export function isProduction(env: Env): boolean {
  return (env.ENVIRONMENT || 'production').toLowerCase() === 'production';
}

// Get environment name
export function getEnvironment(env: Env): string {
  return env.ENVIRONMENT || 'production';
}
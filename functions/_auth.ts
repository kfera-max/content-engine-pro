import { supabaseAnon } from './_supabase';
import { Env } from './_supabase';

export interface AuthUser {
  id: string;
  email?: string;
  user_metadata?: Record<string, any>;
  app_metadata?: Record<string, any>;
}

/**
 * Require authenticated user for API endpoints
 */
export async function requireUser(env: Env, request: Request): Promise<AuthUser> {
  const authz = request.headers.get('authorization') || '';
  const token = authz.toLowerCase().startsWith('bearer ')
    ? authz.slice(7)
    : null;

  if (!token) {
    throw new Response('Unauthorized: No token provided', { status: 401 });
  }

  const sb = supabaseAnon(env);
  const { data, error } = await sb.auth.getUser(token);

  if (error || !data?.user) {
    throw new Response('Unauthorized: Invalid token', { status: 401 });
  }

  return data.user;
}

/**
 * Get user without requiring authentication (returns null if not authenticated)
 */
export async function getUser(env: Env, request: Request): Promise<AuthUser | null> {
  try {
    return await requireUser(env, request);
  } catch {
    return null;
  }
}

/**
 * Check if user has specific role in tenant
 */
export async function checkTenantRole(
  env: Env,
  userId: string,
  tenantId: string,
  allowedRoles: string[] = ['owner', 'admin', 'member']
): Promise<string | null> {
  const sb = supabaseAnon(env);

  const { data } = await sb
    .from('tenant_members')
    .select('role')
    .eq('tenant_id', tenantId)
    .eq('user_id', userId)
    .single();

  if (!data || !allowedRoles.includes(data.role)) {
    return null;
  }

  return data.role;
}

/**
 * Require specific tenant role for API endpoints
 */
export async function requireTenantRole(
  env: Env,
  request: Request,
  tenantId: string,
  allowedRoles: string[] = ['owner', 'admin']
): Promise<AuthUser> {
  const user = await requireUser(env, request);
  const role = await checkTenantRole(env, user.id, tenantId, allowedRoles);

  if (!role) {
    throw new Response('Forbidden: Insufficient permissions', { status: 403 });
  }

  return user;
}
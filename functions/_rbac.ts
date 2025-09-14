import { supabaseAdmin } from './_supabase';
import { Env } from './_supabase';

// Check if user has specific module role
export async function canModuleAction(
  env: Env,
  userId: string,
  tenantId: string,
  moduleKey: string,
  requiredRoles: string[]
): Promise<boolean> {
  const sb = supabaseAdmin(env);

  const { data } = await sb
    .from('tenant_user_module_roles')
    .select('role')
    .eq('tenant_id', tenantId)
    .eq('user_id', userId)
    .eq('module_key', moduleKey);

  return (data || []).some(r => requiredRoles.includes(r.role));
}

// Check if user has board meeting role
export async function canBoardAction(
  env: Env,
  userId: string,
  meetingId: string,
  requiredRoles: string[]
): Promise<boolean> {
  const sb = supabaseAdmin(env);

  const { data } = await sb
    .from('board_meeting_roles')
    .select('role')
    .eq('meeting_id', meetingId)
    .eq('user_id', userId);

  return (data || []).some(r => requiredRoles.includes(r.role));
}

// Check if user is tenant owner or admin
export async function isTenantAdmin(
  env: Env,
  userId: string,
  tenantId: string
): Promise<boolean> {
  const sb = supabaseAdmin(env);

  const { data } = await sb
    .from('tenant_members')
    .select('role')
    .eq('tenant_id', tenantId)
    .eq('user_id', userId)
    .maybeSingle();

  return data?.role === 'owner' || data?.role === 'admin';
}

// Grant module role to user
export async function grantModuleRole(
  env: Env,
  tenantId: string,
  userId: string,
  moduleKey: string,
  role: string,
  grantedBy: string
): Promise<boolean> {
  const sb = supabaseAdmin(env);

  const { error } = await sb
    .from('tenant_user_module_roles')
    .upsert({
      tenant_id: tenantId,
      user_id: userId,
      module_key: moduleKey,
      role,
      granted_by: grantedBy,
      granted_at: new Date().toISOString()
    });

  if (error) {
    console.error('Failed to grant module role:', error);
    return false;
  }

  // Log the action
  await sb
    .from('audit_logs')
    .insert({
      tenant_id: tenantId,
      performed_by_user_id: grantedBy,
      action_type: 'module.role_granted',
      action_category: 'security',
      resource_type: 'module_role',
      resource_id: userId,
      status: 'success',
      metadata: {
        module_key: moduleKey,
        role,
        target_user: userId
      }
    });

  return true;
}

// Revoke module role from user
export async function revokeModuleRole(
  env: Env,
  tenantId: string,
  userId: string,
  moduleKey: string,
  role: string,
  revokedBy: string
): Promise<boolean> {
  const sb = supabaseAdmin(env);

  const { error } = await sb
    .from('tenant_user_module_roles')
    .delete()
    .eq('tenant_id', tenantId)
    .eq('user_id', userId)
    .eq('module_key', moduleKey)
    .eq('role', role);

  if (error) {
    console.error('Failed to revoke module role:', error);
    return false;
  }

  // Log the action
  await sb
    .from('audit_logs')
    .insert({
      tenant_id: tenantId,
      performed_by_user_id: revokedBy,
      action_type: 'module.role_revoked',
      action_category: 'security',
      resource_type: 'module_role',
      resource_id: userId,
      status: 'success',
      metadata: {
        module_key: moduleKey,
        role,
        target_user: userId
      }
    });

  return true;
}

// Get all module roles for a user in a tenant
export async function getUserModuleRoles(
  env: Env,
  userId: string,
  tenantId: string
): Promise<{ module_key: string; role: string }[]> {
  const sb = supabaseAdmin(env);

  const { data } = await sb
    .from('tenant_user_module_roles')
    .select('module_key, role')
    .eq('tenant_id', tenantId)
    .eq('user_id', userId);

  return data || [];
}
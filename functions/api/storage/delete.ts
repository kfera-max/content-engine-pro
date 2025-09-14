import { supabaseAdmin } from '../../_supabase';
import { requireUser } from '../../_auth';
import { Env } from '../../_supabase';
import { AuditLogger } from '../../_audit';

// POST /api/storage/delete - Delete file from storage
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const audit = new AuditLogger(env, request);

  try {
    const user = await requireUser(env, request);
    const { tenant_id, path } = await request.json();

    if (!tenant_id || !path) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Tenant ID and path are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Verify user has access to tenant
    const { data: member } = await sb
      .from('tenant_members')
      .select('role')
      .eq('tenant_id', tenant_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!member) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Access denied to this tenant'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Only allow deletion of files in tenant's namespace
    if (!path.startsWith(`${tenant_id}/`)) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Cannot delete files outside tenant namespace'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Delete file
    const { error } = await sb.storage
      .from('uploads')
      .remove([path]);

    if (error) {
      console.error('Failed to delete file:', error);
      return new Response(JSON.stringify({
        error: 'DELETE_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Audit log
    await audit.log({
      tenant_id,
      user_id: user.id,
      action_type: 'storage.delete',
      action_category: 'data',
      resource_type: 'file',
      resource_id: path,
      status: 'success',
      metadata: { path }
    });

    return Response.json({
      success: true,
      deleted: path
    });

  } catch (error) {
    console.error('File deletion error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to delete file'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
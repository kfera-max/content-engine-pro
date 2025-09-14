import { supabaseAdmin } from '../../_supabase';
import { requireUser } from '../../_auth';
import { Env } from '../../_supabase';
import { AuditLogger } from '../../_audit';

// POST /api/storage/sign-upload - Get signed upload URL
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const audit = new AuditLogger(env, request);

  try {
    const user = await requireUser(env, request);
    const { tenant_id, path, contentType } = await request.json();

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

    // Generate tenant-namespaced path
    const date = new Date();
    const yearMonth = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
    const fileName = path.split('/').pop() || `file_${Date.now()}`;
    const fullPath = `${tenant_id}/${yearMonth}/${crypto.randomUUID()}_${fileName}`;

    // Create signed upload URL
    const { data, error } = await sb.storage
      .from('uploads')
      .createSignedUploadUrl(fullPath);

    if (error) {
      console.error('Failed to create signed URL:', error);
      return new Response(JSON.stringify({
        error: 'SIGNED_URL_FAILED',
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
      action_type: 'storage.upload_request',
      action_category: 'data',
      resource_type: 'file',
      resource_name: fileName,
      status: 'success',
      metadata: {
        path: fullPath,
        content_type: contentType
      }
    });

    return Response.json({
      url: data.signedUrl,
      token: data.token,
      path: fullPath,
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString() // 1 hour
    });

  } catch (error) {
    console.error('Signed URL generation error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to generate upload URL'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
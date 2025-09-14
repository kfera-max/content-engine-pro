import { supabaseAdmin } from '../../_supabase';
import { requireUser } from '../../_auth';
import { Env } from '../../_supabase';

// GET /api/storage/list - List files in tenant namespace
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);
    const tenantId = url.searchParams.get('tenant_id');
    const path = url.searchParams.get('path') || '';
    const limit = parseInt(url.searchParams.get('limit') || '100');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    if (!tenantId) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Tenant ID is required'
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
      .eq('tenant_id', tenantId)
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

    // List files in tenant namespace
    const fullPath = path ? `${tenantId}/${path}` : tenantId;

    const { data: files, error } = await sb.storage
      .from('uploads')
      .list(fullPath, {
        limit,
        offset,
        sortBy: {
          column: 'created_at',
          order: 'desc'
        }
      });

    if (error) {
      console.error('Failed to list files:', error);
      return new Response(JSON.stringify({
        error: 'LIST_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get public URLs for files
    const filesWithUrls = files?.map(file => {
      const filePath = `${fullPath}/${file.name}`;
      const { data: urlData } = sb.storage
        .from('uploads')
        .getPublicUrl(filePath);

      return {
        name: file.name,
        size: file.metadata?.size || 0,
        mimetype: file.metadata?.mimetype,
        created_at: file.created_at,
        updated_at: file.updated_at,
        path: filePath,
        url: urlData?.publicUrl
      };
    });

    return Response.json({
      files: filesWithUrls || [],
      count: files?.length || 0,
      hasMore: files?.length === limit
    });

  } catch (error) {
    console.error('File listing error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to list files'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
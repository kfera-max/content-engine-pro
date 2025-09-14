import { supabaseAdmin } from '../../../_supabase';
import { requireUser } from '../../../_auth';
import { canBoardAction } from '../../../_rbac';
import { Env } from '../../../_supabase';

// POST /api/board/minutes/upsert - Create or update meeting minutes
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const { meeting_id, content } = await request.json();

    if (!meeting_id || !content) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'meeting_id and content are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if user has chair or secretary role for this meeting
    const hasPermission = await canBoardAction(env, user.id, meeting_id, ['chair', 'secretary']);

    if (!hasPermission) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Only meeting chair or secretary can edit minutes'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Get meeting details for audit log
    const { data: meeting } = await sb
      .from('board_meetings')
      .select('tenant_id, title')
      .eq('id', meeting_id)
      .single();

    if (!meeting) {
      return new Response(JSON.stringify({
        error: 'NOT_FOUND',
        message: 'Meeting not found'
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Upsert the minutes
    const { data: minutes, error } = await sb
      .from('board_minutes')
      .upsert({
        meeting_id,
        content,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'meeting_id'
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to upsert minutes:', error);
      return new Response(JSON.stringify({
        error: 'UPSERT_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Log the action
    await sb
      .from('audit_logs')
      .insert({
        tenant_id: meeting.tenant_id,
        performed_by_user_id: user.id,
        action_type: 'board.minutes_updated',
        action_category: 'module',
        resource_type: 'board_minutes',
        resource_id: minutes.id,
        status: 'success',
        metadata: {
          meeting_id,
          meeting_title: meeting.title
        }
      });

    return Response.json({
      success: true,
      minutes
    });

  } catch (error) {
    console.error('Minutes upsert error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to update meeting minutes'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// GET /api/board/minutes/get - Get meeting minutes
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);
    const meeting_id = url.searchParams.get('meeting_id');

    if (!meeting_id) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'meeting_id is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Check if user is a member of the tenant
    const { data: meeting } = await sb
      .from('board_meetings')
      .select('tenant_id')
      .eq('id', meeting_id)
      .single();

    if (!meeting) {
      return new Response(JSON.stringify({
        error: 'NOT_FOUND',
        message: 'Meeting not found'
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { data: member } = await sb
      .from('tenant_members')
      .select('role')
      .eq('tenant_id', meeting.tenant_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!member) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'You must be a tenant member to view minutes'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get the minutes
    const { data: minutes, error } = await sb
      .from('board_minutes')
      .select('*')
      .eq('meeting_id', meeting_id)
      .maybeSingle();

    if (error) {
      console.error('Failed to fetch minutes:', error);
      return new Response(JSON.stringify({
        error: 'FETCH_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return Response.json({
      minutes: minutes || null
    });

  } catch (error) {
    console.error('Minutes fetch error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch meeting minutes'
    }), {
        status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
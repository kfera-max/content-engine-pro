import { supabaseAdmin } from '../../_supabase';
import { requireUser } from '../../_auth';
import { Env } from '../../_supabase';
import { AuditLogger } from '../../_audit';

// Generate random token
function generateToken(length = 40): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

// POST /api/tenants/invite - Create invitation
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const audit = new AuditLogger(env, request);

  try {
    const user = await requireUser(env, request);
    const { tenant_id, email, role = 'member' } = await request.json();

    if (!tenant_id || !email) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Tenant ID and email are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Check permissions
    const { data: member } = await sb
      .from('tenant_members')
      .select('role')
      .eq('tenant_id', tenant_id)
      .eq('user_id', user.id)
      .single();

    if (!member || !['owner', 'admin'].includes(member.role)) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Only owners and admins can invite members'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if user already exists
    const { data: existingMember } = await sb
      .from('tenant_members')
      .select('user_id')
      .eq('tenant_id', tenant_id)
      .eq('user_id', user.id)
      .single();

    if (existingMember) {
      return new Response(JSON.stringify({
        error: 'ALREADY_MEMBER',
        message: 'User is already a member of this tenant'
      }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Generate invitation
    const token = generateToken();
    const expires_at = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: invite, error } = await sb
      .from('tenant_invites')
      .insert({
        tenant_id,
        email,
        role,
        token,
        expires_at,
        created_by: user.id
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to create invitation:', error);
      return new Response(JSON.stringify({
        error: 'CREATE_FAILED',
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
      action_type: 'tenant.invite_create',
      action_category: 'settings',
      resource_type: 'invitation',
      resource_id: invite.id,
      new_value: { email, role },
      status: 'success',
      metadata: { invite_id: invite.id }
    });

    // In production, send email here using Resend/SendGrid
    // await sendInvitationEmail(email, token, tenantName);

    const inviteUrl = `${env.APP_URL || 'https://app.contentengine.pro'}/join?token=${token}`;

    return Response.json({
      invite: {
        id: invite.id,
        email: invite.email,
        role: invite.role,
        expires_at: invite.expires_at,
        invite_url: inviteUrl
      }
    });

  } catch (error) {
    console.error('Invitation creation error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to create invitation'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// GET /api/tenants/invite - List invitations
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);
    const tenantId = url.searchParams.get('tenant_id');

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

    // Check permissions
    const { data: member } = await sb
      .from('tenant_members')
      .select('role')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .single();

    if (!member || !['owner', 'admin'].includes(member.role)) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Insufficient permissions'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get pending invitations
    const { data: invites, error } = await sb
      .from('tenant_invites')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('accepted', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });

    if (error) {
      return new Response(JSON.stringify({
        error: 'FETCH_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return Response.json({
      invites: invites || [],
      count: invites?.length || 0
    });

  } catch (error) {
    console.error('Invitations fetch error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch invitations'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// DELETE /api/tenants/invite/:id - Revoke invitation
export const onRequestDelete: PagesFunction<Env> = async ({ env, request, params }) => {
  const audit = new AuditLogger(env, request);

  try {
    const user = await requireUser(env, request);
    const inviteId = params.id as string;

    if (!inviteId) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Invitation ID is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Get invitation details
    const { data: invite } = await sb
      .from('tenant_invites')
      .select('*, tenants(name)')
      .eq('id', inviteId)
      .single();

    if (!invite) {
      return new Response(JSON.stringify({
        error: 'NOT_FOUND',
        message: 'Invitation not found'
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check permissions
    const { data: member } = await sb
      .from('tenant_members')
      .select('role')
      .eq('tenant_id', invite.tenant_id)
      .eq('user_id', user.id)
      .single();

    if (!member || !['owner', 'admin'].includes(member.role)) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Insufficient permissions'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Delete invitation
    const { error } = await sb
      .from('tenant_invites')
      .delete()
      .eq('id', inviteId)
      .eq('accepted', false);

    if (error) {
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
      tenant_id: invite.tenant_id,
      user_id: user.id,
      action_type: 'tenant.invite_revoke',
      action_category: 'settings',
      resource_type: 'invitation',
      resource_id: inviteId,
      old_value: { email: invite.email, role: invite.role },
      status: 'success'
    });

    return Response.json({ success: true });

  } catch (error) {
    console.error('Invitation revocation error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to revoke invitation'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
import { supabaseAdmin } from '../../_supabase';
import { requireUser } from '../../_auth';
import { Env } from '../../_supabase';
import { AuditLogger } from '../../_audit';

// POST /api/tenants/accept-invite - Accept invitation
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const audit = new AuditLogger(env, request);

  try {
    const user = await requireUser(env, request);
    const { token } = await request.json();

    if (!token) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Invitation token is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Find invitation
    const { data: invite } = await sb
      .from('tenant_invites')
      .select(`
        *,
        tenants(id, name, slug)
      `)
      .eq('token', token)
      .maybeSingle();

    if (!invite) {
      return new Response(JSON.stringify({
        error: 'INVALID_TOKEN',
        message: 'Invalid invitation token'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if already accepted
    if (invite.accepted) {
      return new Response(JSON.stringify({
        error: 'ALREADY_ACCEPTED',
        message: 'This invitation has already been accepted'
      }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if expired
    if (new Date(invite.expires_at) < new Date()) {
      return new Response(JSON.stringify({
        error: 'EXPIRED',
        message: 'This invitation has expired'
      }), {
        status: 410,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if user email matches (if invitation is email-specific)
    if (invite.email && invite.email !== '') {
      const { data: userData } = await sb
        .from('auth.users')
        .select('email')
        .eq('id', user.id)
        .single();

      if (userData?.email !== invite.email) {
        return new Response(JSON.stringify({
          error: 'EMAIL_MISMATCH',
          message: 'This invitation is for a different email address'
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Check if already a member
    const { data: existingMember } = await sb
      .from('tenant_members')
      .select('role')
      .eq('tenant_id', invite.tenant_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existingMember) {
      // Update role if different
      if (existingMember.role !== invite.role) {
        await sb
          .from('tenant_members')
          .update({ role: invite.role })
          .eq('tenant_id', invite.tenant_id)
          .eq('user_id', user.id);
      }

      // Mark invitation as accepted
      await sb
        .from('tenant_invites')
        .update({
          accepted: true,
          accepted_at: new Date().toISOString(),
          accepted_by: user.id
        })
        .eq('id', invite.id);

      return Response.json({
        success: true,
        message: 'Already a member, role updated',
        tenant: {
          id: invite.tenants.id,
          name: invite.tenants.name,
          slug: invite.tenants.slug,
          role: invite.role
        }
      });
    }

    // Add user to tenant
    const { error: memberError } = await sb
      .from('tenant_members')
      .insert({
        tenant_id: invite.tenant_id,
        user_id: user.id,
        role: invite.role,
        invited_by: invite.created_by,
        invite_id: invite.id
      });

    if (memberError) {
      console.error('Failed to add tenant member:', memberError);
      return new Response(JSON.stringify({
        error: 'JOIN_FAILED',
        message: memberError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Mark invitation as accepted
    const { error: updateError } = await sb
      .from('tenant_invites')
      .update({
        accepted: true,
        accepted_at: new Date().toISOString(),
        accepted_by: user.id
      })
      .eq('id', invite.id);

    if (updateError) {
      console.error('Failed to update invitation:', updateError);
    }

    // Audit log
    await audit.log({
      tenant_id: invite.tenant_id,
      user_id: user.id,
      action_type: 'tenant.invite_accept',
      action_category: 'auth',
      resource_type: 'invitation',
      resource_id: invite.id,
      status: 'success',
      metadata: {
        role: invite.role,
        invited_by: invite.created_by
      }
    });

    return Response.json({
      success: true,
      tenant: {
        id: invite.tenants.id,
        name: invite.tenants.name,
        slug: invite.tenants.slug,
        role: invite.role
      }
    });

  } catch (error) {
    console.error('Invitation acceptance error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to accept invitation'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// GET /api/tenants/accept-invite - Validate invitation token
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const url = new URL(request.url);
    const token = url.searchParams.get('token');

    if (!token) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Token is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Find invitation
    const { data: invite } = await sb
      .from('tenant_invites')
      .select(`
        id,
        email,
        role,
        expires_at,
        accepted,
        tenants(id, name, slug)
      `)
      .eq('token', token)
      .maybeSingle();

    if (!invite) {
      return Response.json({
        valid: false,
        reason: 'INVALID_TOKEN'
      });
    }

    if (invite.accepted) {
      return Response.json({
        valid: false,
        reason: 'ALREADY_ACCEPTED'
      });
    }

    if (new Date(invite.expires_at) < new Date()) {
      return Response.json({
        valid: false,
        reason: 'EXPIRED'
      });
    }

    return Response.json({
      valid: true,
      invitation: {
        email: invite.email,
        role: invite.role,
        tenant: {
          id: invite.tenants.id,
          name: invite.tenants.name,
          slug: invite.tenants.slug
        }
      }
    });

  } catch (error) {
    console.error('Token validation error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to validate token'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
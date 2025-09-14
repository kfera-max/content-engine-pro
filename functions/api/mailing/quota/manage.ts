import { supabaseAdmin } from '../../../_supabase';
import { requireUser } from '../../../_auth';
import { canModuleAction, isTenantAdmin } from '../../../_rbac';
import { Env } from '../../../_supabase';

// GET /api/mailing/quota/manage - Get quota status
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);
    const tenant_id = url.searchParams.get('tenant_id');

    if (!tenant_id) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'tenant_id is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if user has permission
    const hasPermission = await canModuleAction(
      env,
      user.id,
      tenant_id,
      'mailing',
      ['viewer', 'analyst', 'manager']
    );

    if (!hasPermission) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'You need mailing viewer permission to access quota information'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Get quota status
    const { data: quota, error: quotaError } = await sb
      .from('mailing_quota_status')
      .select('*')
      .eq('tenant_id', tenant_id)
      .single();

    if (quotaError && quotaError.code !== 'PGRST116') {
      console.error('Failed to fetch quota:', quotaError);
      return new Response(JSON.stringify({
        error: 'FETCH_ERROR',
        message: quotaError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get suppression stats
    const { data: suppressionStats, error: suppressionError } = await sb
      .from('email_suppression_list')
      .select('suppression_type')
      .eq('tenant_id', tenant_id);

    const suppressionCounts = suppressionStats?.reduce((acc, item) => {
      acc[item.suppression_type] = (acc[item.suppression_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>) || {};

    // Get recent bounces
    const { data: recentBounces, error: bounceError } = await sb
      .from('email_bounces')
      .select('bounce_type, COUNT(*)')
      .eq('tenant_id', tenant_id)
      .gte('occurred_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .groupBy('bounce_type');

    return Response.json({
      quota: quota || {
        daily_limit: 10000,
        current_daily_usage: 0,
        daily_remaining: 10000,
        daily_usage_pct: 0,
        hourly_limit: 1000,
        current_hourly_usage: 0,
        hourly_remaining: 1000,
        hourly_usage_pct: 0,
        monthly_limit: 250000,
        current_monthly_usage: 0,
        monthly_remaining: 250000,
        monthly_usage_pct: 0
      },
      suppression: {
        total: Object.values(suppressionCounts).reduce((a, b) => a + b, 0),
        by_type: suppressionCounts
      },
      recent_bounces: recentBounces || []
    });

  } catch (error) {
    console.error('Quota fetch error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch quota information'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// PUT /api/mailing/quota/manage - Update quota limits (admin only)
export const onRequestPut: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const {
      tenant_id,
      daily_limit,
      hourly_limit,
      monthly_limit,
      rate_limit_per_second
    } = await request.json();

    if (!tenant_id) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'tenant_id is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Only tenant admins can update quotas
    const isAdmin = await isTenantAdmin(env, user.id, tenant_id);

    if (!isAdmin) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Only tenant administrators can update quota limits'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Update quota limits
    const updates: any = {};
    if (daily_limit !== undefined) updates.daily_limit = daily_limit;
    if (hourly_limit !== undefined) updates.hourly_limit = hourly_limit;
    if (monthly_limit !== undefined) updates.monthly_limit = monthly_limit;
    if (rate_limit_per_second !== undefined) updates.rate_limit_per_second = rate_limit_per_second;

    const { error: updateError } = await sb
      .from('mailing_quotas')
      .upsert({
        tenant_id,
        ...updates,
        updated_at: new Date().toISOString()
      });

    if (updateError) {
      console.error('Failed to update quota:', updateError);
      return new Response(JSON.stringify({
        error: 'UPDATE_ERROR',
        message: updateError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Log the update
    await sb
      .from('audit_logs')
      .insert({
        tenant_id,
        performed_by_user_id: user.id,
        action_type: 'mailing.quota_updated',
        action_category: 'module',
        resource_type: 'mailing_quota',
        resource_id: tenant_id,
        status: 'success',
        metadata: updates
      });

    return Response.json({
      success: true,
      message: 'Quota limits updated successfully'
    });

  } catch (error) {
    console.error('Quota update error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to update quota limits'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// POST /api/mailing/quota/manage - Manage suppression list
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const {
      action,
      tenant_id,
      email,
      suppression_type,
      reason,
      expires_in_days
    } = await request.json();

    if (!tenant_id || !email || !action) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'tenant_id, email, and action are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if user has mailing manager permission
    const hasPermission = await canModuleAction(
      env,
      user.id,
      tenant_id,
      'mailing',
      ['manager']
    );

    if (!hasPermission) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'You need mailing manager permission to manage suppression list'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    if (action === 'suppress') {
      // Add to suppression list
      const expires_at = expires_in_days
        ? new Date(Date.now() + expires_in_days * 24 * 60 * 60 * 1000).toISOString()
        : null;

      const { error: suppressError } = await sb
        .from('email_suppression_list')
        .upsert({
          email: email.toLowerCase(),
          tenant_id,
          suppression_type: suppression_type || 'manual',
          reason: reason || 'Manually added by administrator',
          source: 'manual',
          expires_at,
          created_at: new Date().toISOString()
        });

      if (suppressError) {
        console.error('Failed to add suppression:', suppressError);
        return new Response(JSON.stringify({
          error: 'SUPPRESSION_ERROR',
          message: suppressError.message
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Log the action
      await sb
        .from('audit_logs')
        .insert({
          tenant_id,
          performed_by_user_id: user.id,
          action_type: 'mailing.suppression_added',
          action_category: 'module',
          resource_type: 'suppression_list',
          resource_id: email,
          status: 'success',
          metadata: {
            email,
            suppression_type: suppression_type || 'manual',
            reason,
            expires_in_days
          }
        });

      return Response.json({
        success: true,
        message: `Email ${email} added to suppression list`
      });

    } else if (action === 'unsuppress') {
      // Remove from suppression list
      const { error: unsuppressError } = await sb
        .from('email_suppression_list')
        .delete()
        .eq('email', email.toLowerCase())
        .eq('tenant_id', tenant_id);

      if (unsuppressError) {
        console.error('Failed to remove suppression:', unsuppressError);
        return new Response(JSON.stringify({
          error: 'UNSUPPRESSION_ERROR',
          message: unsuppressError.message
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Log the action
      await sb
        .from('audit_logs')
        .insert({
          tenant_id,
          performed_by_user_id: user.id,
          action_type: 'mailing.suppression_removed',
          action_category: 'module',
          resource_type: 'suppression_list',
          resource_id: email,
          status: 'success',
          metadata: { email }
        });

      return Response.json({
        success: true,
        message: `Email ${email} removed from suppression list`
      });

    } else {
      return new Response(JSON.stringify({
        error: 'INVALID_ACTION',
        message: 'Action must be either "suppress" or "unsuppress"'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

  } catch (error) {
    console.error('Suppression management error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to manage suppression list'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
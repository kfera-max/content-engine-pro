import { supabaseAdmin } from '../../_supabase';
import { requireUser } from '../../_auth';
import { isTenantAdmin } from '../../_rbac';
import { validateInterval, parseNextRun, dispatchJob } from '../../_jobs';
import { Env } from '../../_supabase';

// GET /api/automation/jobs - List jobs
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);
    const tenant_id = url.searchParams.get('tenant_id');

    const sb = supabaseAdmin(env);

    // Build query
    let query = sb
      .from('automation_job_metrics')
      .select('*')
      .order('created_at', { ascending: false });

    if (tenant_id) {
      // Check if user is admin for this tenant
      const isAdmin = await isTenantAdmin(env, user.id, tenant_id);
      if (!isAdmin) {
        return new Response(JSON.stringify({
          error: 'FORBIDDEN',
          message: 'Only tenant administrators can view automation jobs'
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      query = query.eq('tenant_id', tenant_id);
    }

    const { data: jobs, error } = await query;

    if (error) {
      throw error;
    }

    // Get health check
    const { data: health } = await sb.rpc('automation_health_check');

    return Response.json({
      jobs: jobs || [],
      health: health?.[0] || {}
    });

  } catch (error) {
    console.error('Jobs list error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to list automation jobs'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// POST /api/automation/jobs - Create job
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const body = await request.json();
    const { tenant_id, type, cron, timezone = 'UTC', args = {}, enabled = true } = body;

    if (!type || !cron) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'type and cron are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Get job type info
    const { data: jobType, error: typeError } = await sb
      .from('automation_job_types')
      .select('*')
      .eq('key', type)
      .single();

    if (typeError || !jobType) {
      return new Response(JSON.stringify({
        error: 'UNKNOWN_TYPE',
        message: `Unknown job type: ${type}`
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Validate scope
    if (jobType.scope === 'tenant' && !tenant_id) {
      return new Response(JSON.stringify({
        error: 'TENANT_REQUIRED',
        message: 'Tenant ID is required for tenant-scoped jobs'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (jobType.scope === 'platform' && tenant_id) {
      return new Response(JSON.stringify({
        error: 'PLATFORM_ONLY',
        message: 'Platform jobs cannot be tenant-specific'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check permissions
    if (tenant_id) {
      const isAdmin = await isTenantAdmin(env, user.id, tenant_id);
      if (!isAdmin) {
        return new Response(JSON.stringify({
          error: 'FORBIDDEN',
          message: 'Only tenant administrators can create automation jobs'
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } else if (jobType.requires_admin) {
      // Platform jobs require super admin (implement your super admin check)
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Platform jobs require super administrator privileges'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Validate cron interval
    const validation = validateInterval(cron, jobType.min_interval_sec);
    if (!validation.valid) {
      return new Response(JSON.stringify({
        error: 'INVALID_SCHEDULE',
        message: validation.message
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Create job
    const { data: job, error: createError } = await sb
      .from('automation_jobs')
      .insert({
        tenant_id,
        type,
        cron,
        timezone,
        args,
        enabled,
        next_run: validation.nextRun.toISOString(),
        created_by: user.id
      })
      .select()
      .single();

    if (createError) {
      throw createError;
    }

    // Log creation
    await sb
      .from('audit_logs')
      .insert({
        tenant_id,
        performed_by_user_id: user.id,
        action_type: 'automation.job_created',
        action_category: 'automation',
        resource_type: 'automation_job',
        resource_id: job.id,
        status: 'success',
        metadata: { type, cron, timezone }
      });

    return Response.json({ job });

  } catch (error) {
    console.error('Job creation error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to create automation job'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// PUT /api/automation/jobs - Update job
export const onRequestPut: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const body = await request.json();
    const { job_id, enabled, cron, timezone, args } = body;

    if (!job_id) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'job_id is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Get existing job
    const { data: job, error: fetchError } = await sb
      .from('automation_jobs')
      .select('*, automation_job_types(*)')
      .eq('id', job_id)
      .single();

    if (fetchError || !job) {
      return new Response(JSON.stringify({
        error: 'NOT_FOUND',
        message: 'Job not found'
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check permissions
    if (job.tenant_id) {
      const isAdmin = await isTenantAdmin(env, user.id, job.tenant_id);
      if (!isAdmin) {
        return new Response(JSON.stringify({
          error: 'FORBIDDEN',
          message: 'Only tenant administrators can update automation jobs'
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Build update
    const updates: any = { updated_at: new Date().toISOString() };
    if (enabled !== undefined) updates.enabled = enabled;
    if (timezone) updates.timezone = timezone;
    if (args) updates.args = args;

    // Validate and update cron if provided
    if (cron) {
      const validation = validateInterval(cron, job.automation_job_types.min_interval_sec);
      if (!validation.valid) {
        return new Response(JSON.stringify({
          error: 'INVALID_SCHEDULE',
          message: validation.message
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      updates.cron = cron;
      updates.next_run = validation.nextRun.toISOString();
    }

    // Update job
    const { error: updateError } = await sb
      .from('automation_jobs')
      .update(updates)
      .eq('id', job_id);

    if (updateError) {
      throw updateError;
    }

    return Response.json({ success: true });

  } catch (error) {
    console.error('Job update error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to update automation job'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// DELETE /api/automation/jobs - Delete job
export const onRequestDelete: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);
    const job_id = url.searchParams.get('job_id');

    if (!job_id) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'job_id is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Get job
    const { data: job } = await sb
      .from('automation_jobs')
      .select('tenant_id')
      .eq('id', job_id)
      .single();

    if (!job) {
      return new Response(JSON.stringify({
        error: 'NOT_FOUND',
        message: 'Job not found'
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check permissions
    if (job.tenant_id) {
      const isAdmin = await isTenantAdmin(env, user.id, job.tenant_id);
      if (!isAdmin) {
        return new Response(JSON.stringify({
          error: 'FORBIDDEN',
          message: 'Only tenant administrators can delete automation jobs'
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Delete job (cascades to runs)
    const { error: deleteError } = await sb
      .from('automation_jobs')
      .delete()
      .eq('id', job_id);

    if (deleteError) {
      throw deleteError;
    }

    return Response.json({ success: true });

  } catch (error) {
    console.error('Job deletion error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to delete automation job'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
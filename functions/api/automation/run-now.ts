import { supabaseAdmin } from '../../_supabase';
import { requireUser } from '../../_auth';
import { isTenantAdmin } from '../../_rbac';
import { dispatchJob } from '../../_jobs';
import { Env } from '../../_supabase';

// POST /api/automation/run-now - Execute job immediately
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const { job_id } = await request.json();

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

    // Get job details
    const { data: job, error: fetchError } = await sb
      .from('automation_jobs')
      .select('*')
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
          message: 'Only tenant administrators can run jobs'
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Check if job is already running
    const { data: runningCheck } = await sb
      .from('automation_job_runs')
      .select('id')
      .eq('job_id', job_id)
      .eq('status', 'running')
      .single();

    if (runningCheck) {
      return new Response(JSON.stringify({
        error: 'JOB_RUNNING',
        message: 'Job is already running'
      }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Rate limit: max 1 manual run per minute per job
    const { data: recentRun } = await sb
      .from('automation_job_runs')
      .select('started_at')
      .eq('job_id', job_id)
      .gte('started_at', new Date(Date.now() - 60000).toISOString())
      .order('started_at', { ascending: false })
      .limit(1)
      .single();

    if (recentRun) {
      return new Response(JSON.stringify({
        error: 'RATE_LIMITED',
        message: 'Please wait at least 1 minute between manual runs'
      }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Dispatch the job
    const result = await dispatchJob(env, job);

    // Log manual execution
    await sb
      .from('audit_logs')
      .insert({
        tenant_id: job.tenant_id,
        performed_by_user_id: user.id,
        action_type: 'automation.job_manual_run',
        action_category: 'automation',
        resource_type: 'automation_job',
        resource_id: job_id,
        status: result.ok ? 'success' : 'fail',
        metadata: {
          job_type: job.type,
          result: result.message
        }
      });

    return Response.json({
      success: result.ok,
      message: result.message,
      output: result.output
    });

  } catch (error) {
    console.error('Manual run error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to run job'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
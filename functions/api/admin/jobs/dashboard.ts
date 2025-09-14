import { supabaseAdmin } from '../../../_supabase';
import { requireUser } from '../../../_auth';
import { Env } from '../../../_supabase';

// GET /api/admin/jobs/dashboard - Get job runs dashboard data
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);

    const job_type = url.searchParams.get('job_type'); // cron, webhook, manual, system
    const status = url.searchParams.get('status'); // running, success, failed, partial, timeout
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    const sb = supabaseAdmin(env);

    // Check if user is system admin
    const { data: isAdmin } = await sb.rpc('is_system_admin', {
      p_user_id: user.id
    });

    if (!isAdmin) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Only system admins can access job dashboard'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get job runs with filters
    let query = sb
      .from('job_runs')
      .select('*', { count: 'exact' });

    if (job_type) query = query.eq('job_type', job_type);
    if (status) query = query.eq('status', status);

    query = query
      .order('started_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data: jobs, error: jobError, count } = await query;

    if (jobError) {
      console.error('Job query error:', jobError);
      return new Response(JSON.stringify({
        error: 'QUERY_FAILED',
        message: jobError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get summary statistics
    const { data: stats } = await sb
      .from('job_runs')
      .select('status')
      .gte('started_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    const summary = {
      total_24h: stats?.length || 0,
      success_24h: stats?.filter(j => j.status === 'success').length || 0,
      failed_24h: stats?.filter(j => j.status === 'failed').length || 0,
      running: stats?.filter(j => j.status === 'running').length || 0
    };

    // Get job type distribution
    const { data: distribution } = await sb
      .rpc('get_job_distribution');

    return Response.json({
      jobs: jobs || [],
      summary,
      distribution: distribution || [],
      pagination: {
        total: count || 0,
        limit,
        offset,
        has_more: (count || 0) > offset + limit
      }
    });

  } catch (error) {
    console.error('Dashboard error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch job dashboard'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// POST /api/admin/jobs/retry - Retry a failed job
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const { job_id, job_name, job_type } = await request.json();

    const sb = supabaseAdmin(env);

    // Check admin status
    const { data: isAdmin } = await sb.rpc('is_system_admin', {
      p_user_id: user.id
    });

    if (!isAdmin) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Only system admins can retry jobs'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (job_id) {
      // Retry specific job
      const { data: job } = await sb
        .from('job_runs')
        .select('*')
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

      // Create new job run for retry
      const { data: newJob, error } = await sb
        .from('job_runs')
        .insert({
          job_name: job.job_name,
          job_type: 'manual',
          metadata: {
            ...job.metadata,
            retry_of: job_id,
            retry_attempt: (job.retry_count || 0) + 1
          }
        })
        .select()
        .single();

      if (error) {
        console.error('Retry creation error:', error);
        return new Response(JSON.stringify({
          error: 'RETRY_FAILED',
          message: error.message
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Trigger the actual job execution based on job_name
      // This would typically call the appropriate function
      await triggerJob(env, job.job_name, newJob.id);

      return Response.json({
        success: true,
        job_id: newJob.id,
        message: `Job ${job.job_name} queued for retry`
      });

    } else if (job_name && job_type) {
      // Trigger new job manually
      const { data: newJob, error } = await sb
        .from('job_runs')
        .insert({
          job_name,
          job_type: 'manual',
          metadata: {
            triggered_by: user.id,
            triggered_at: new Date().toISOString()
          }
        })
        .select()
        .single();

      if (error) {
        console.error('Job creation error:', error);
        return new Response(JSON.stringify({
          error: 'JOB_FAILED',
          message: error.message
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Trigger the job
      await triggerJob(env, job_name, newJob.id);

      return Response.json({
        success: true,
        job_id: newJob.id,
        message: `Job ${job_name} started successfully`
      });
    }

    return new Response(JSON.stringify({
      error: 'INVALID_REQUEST',
      message: 'Either job_id or job_name+job_type required'
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Retry error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to retry job'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// Helper function to trigger jobs
async function triggerJob(env: Env, jobName: string, jobId: string) {
  const sb = supabaseAdmin(env);

  try {
    // Based on job name, trigger appropriate function
    switch (jobName) {
      case 'cleanup_retired_modules':
        await sb.rpc('cleanup_retired_modules');
        break;

      case 'process_webhook_dlq':
        await processWebhookDLQ(env);
        break;

      case 'sync_module_versions':
        await syncModuleVersions(env);
        break;

      case 'generate_usage_reports':
        await generateUsageReports(env);
        break;

      default:
        throw new Error(`Unknown job: ${jobName}`);
    }

    // Mark job as complete
    await sb.rpc('complete_job_run', {
      p_job_id: jobId,
      p_status: 'success'
    });

  } catch (error) {
    // Mark job as failed
    await sb.rpc('complete_job_run', {
      p_job_id: jobId,
      p_status: 'failed',
      p_error_message: error.message
    });
    throw error;
  }
}

// Process webhook DLQ
async function processWebhookDLQ(env: Env) {
  const sb = supabaseAdmin(env);

  // Get pending webhooks
  const { data: webhooks } = await sb
    .from('webhook_dlq')
    .select('*')
    .eq('status', 'pending')
    .lte('next_retry_at', new Date().toISOString())
    .limit(10);

  if (!webhooks || webhooks.length === 0) {
    return;
  }

  for (const webhook of webhooks) {
    try {
      // Attempt to send webhook
      const response = await fetch(webhook.webhook_url, {
        method: webhook.method || 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...webhook.headers
        },
        body: JSON.stringify(webhook.payload)
      });

      if (response.ok) {
        // Mark as success
        await sb
          .from('webhook_dlq')
          .update({
            status: 'success',
            completed_at: new Date().toISOString()
          })
          .eq('id', webhook.id);
      } else {
        // Update retry count
        const retryCount = webhook.retry_count + 1;
        const maxRetries = webhook.max_retries || 5;

        await sb
          .from('webhook_dlq')
          .update({
            status: retryCount >= maxRetries ? 'abandoned' : 'retrying',
            retry_count: retryCount,
            last_attempted_at: new Date().toISOString(),
            next_retry_at: new Date(Date.now() + Math.pow(2, retryCount) * 60000).toISOString(), // Exponential backoff
            error_message: `HTTP ${response.status}: ${response.statusText}`
          })
          .eq('id', webhook.id);
      }
    } catch (error) {
      // Update with error
      await sb
        .from('webhook_dlq')
        .update({
          retry_count: webhook.retry_count + 1,
          last_attempted_at: new Date().toISOString(),
          next_retry_at: new Date(Date.now() + 5 * 60000).toISOString(),
          error_message: error.message
        })
        .eq('id', webhook.id);
    }
  }
}

// Sync module versions
async function syncModuleVersions(env: Env) {
  const sb = supabaseAdmin(env);

  // Get all modules that need version checking
  const { data: modules } = await sb
    .from('module_installations')
    .select('*')
    .eq('auto_update', true);

  if (!modules) return;

  for (const module of modules) {
    // Check for latest version in marketplace
    const { data: marketplaceModule } = await sb
      .from('marketplace_modules')
      .select('latest_version')
      .eq('id', module.module_id)
      .single();

    if (marketplaceModule && marketplaceModule.latest_version !== module.installed_version) {
      // Update to latest version
      await sb
        .from('module_installations')
        .update({
          installed_version: marketplaceModule.latest_version,
          updated_at: new Date().toISOString()
        })
        .eq('id', module.id);

      // Log the update
      await sb
        .from('audit_logs')
        .insert({
          tenant_id: module.tenant_id,
          action_type: 'module.auto_updated',
          action_category: 'module',
          resource_type: 'module',
          resource_id: module.module_id,
          metadata: {
            from_version: module.installed_version,
            to_version: marketplaceModule.latest_version
          }
        });
    }
  }
}

// Generate usage reports
async function generateUsageReports(env: Env) {
  const sb = supabaseAdmin(env);

  // Get all tenants
  const { data: tenants } = await sb
    .from('tenants')
    .select('*');

  if (!tenants) return;

  for (const tenant of tenants) {
    // Calculate usage metrics for the past month
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 1);

    // Get AI usage
    const { data: aiUsage } = await sb
      .from('ai_request_logs')
      .select('tokens_used')
      .eq('tenant_id', tenant.id)
      .gte('created_at', startDate.toISOString());

    const totalTokens = aiUsage?.reduce((sum, log) => sum + (log.tokens_used || 0), 0) || 0;

    // Get storage usage
    const { data: storageFiles } = await sb.storage
      .from('uploads')
      .list(tenant.id);

    const storageSize = storageFiles?.reduce((sum, file) => sum + (file.metadata?.size || 0), 0) || 0;

    // Store metrics
    await sb
      .from('system_metrics')
      .insert([
        {
          metric_type: 'tenant_usage',
          metric_name: 'ai_tokens',
          metric_value: totalTokens,
          unit: 'tokens',
          tags: { tenant_id: tenant.id },
          aggregation_period: 'month'
        },
        {
          metric_type: 'tenant_usage',
          metric_name: 'storage_size',
          metric_value: storageSize,
          unit: 'bytes',
          tags: { tenant_id: tenant.id },
          aggregation_period: 'month'
        }
      ]);
  }
}
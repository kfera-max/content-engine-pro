import { supabaseAdmin } from './_supabase';
import { Env } from './_supabase';

// Parse cron expression and calculate next run time
export function parseNextRun(cronExpr: string, timezone: string = 'UTC'): Date {
  const now = new Date();

  // Simple cron parser for common patterns
  // In production, use a proper cron library like cron-parser
  const patterns: Record<string, () => Date> = {
    '* * * * *': () => new Date(now.getTime() + 60 * 1000), // Every minute
    '*/5 * * * *': () => new Date(Math.ceil(now.getTime() / (5 * 60 * 1000)) * 5 * 60 * 1000), // Every 5 minutes
    '*/15 * * * *': () => new Date(Math.ceil(now.getTime() / (15 * 60 * 1000)) * 15 * 60 * 1000), // Every 15 minutes
    '0 * * * *': () => new Date(now.setMinutes(0, 0, 0) + 60 * 60 * 1000), // Every hour
    '0 0 * * *': () => new Date(now.setHours(24, 0, 0, 0)), // Daily at midnight
    '0 2 * * 1': () => {
      const d = new Date(now);
      d.setDate(d.getDate() + ((1 + 7 - d.getDay()) % 7 || 7));
      d.setHours(2, 0, 0, 0);
      return d;
    }, // Weekly on Monday at 2 AM
  };

  const calculator = patterns[cronExpr];
  if (calculator) {
    return calculator();
  }

  // Default: run in 1 hour
  return new Date(now.getTime() + 60 * 60 * 1000);
}

// Validate cron expression against minimum interval
export function validateInterval(
  cronExpr: string,
  minIntervalSec: number
): { valid: boolean; nextRun: Date; message?: string } {
  const next1 = parseNextRun(cronExpr);
  const next2 = parseNextRun(cronExpr);
  next2.setTime(next1.getTime() + 1); // Simulate time passing

  const intervalMs = next2.getTime() - next1.getTime();
  const intervalSec = intervalMs / 1000;

  if (intervalSec < minIntervalSec) {
    return {
      valid: false,
      nextRun: next1,
      message: `Schedule too frequent. Minimum interval is ${minIntervalSec} seconds.`
    };
  }

  return { valid: true, nextRun: next1 };
}

// Job dispatcher
export async function dispatchJob(
  env: Env,
  job: any
): Promise<{ ok: boolean; message: string; output?: any }> {
  const sb = supabaseAdmin(env);
  const startTime = Date.now();

  // Log job start
  const { data: runRecord } = await sb
    .from('automation_job_runs')
    .insert({
      job_id: job.id,
      status: 'running',
      started_at: new Date().toISOString()
    })
    .select()
    .single();

  const runId = runRecord?.id;

  const completeRun = async (
    status: 'success' | 'fail',
    message: string,
    output?: any
  ) => {
    if (runId) {
      await sb
        .from('automation_job_runs')
        .update({
          status,
          finished_at: new Date().toISOString(),
          duration_ms: Date.now() - startTime,
          message,
          output
        })
        .eq('id', runId);
    }

    // Update job status
    await sb
      .from('automation_jobs')
      .update({
        last_status: status,
        failure_count: status === 'fail' ? job.failure_count + 1 : 0,
        updated_at: new Date().toISOString()
      })
      .eq('id', job.id);
  };

  try {
    let result: any;

    switch (job.type) {
      case 'backup':
        // Call backup API
        const backupRes = await fetch(
          new URL('/api/archive/export-tenant', env.BASE_URL || 'http://localhost:8788').toString(),
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tenant_id: job.tenant_id,
              ...job.args
            })
          }
        );
        result = await backupRes.json();
        break;

      case 'mv_refresh':
        // Refresh materialized views
        const mvRes = await sb.rpc('refresh_all_materialized_views');
        result = { refreshed: true, ...mvRes };
        break;

      case 'rollup':
        // Run analytics rollup
        const rollupRes = await sb.rpc('run_scheduled_rollups');
        result = { rollup: true, ...rollupRes };
        break;

      case 'mailing_send':
        // Process mailing queue
        const mailRes = await fetch(
          new URL('/cron/mailing-send', env.BASE_URL || 'http://localhost:8788').toString(),
          { method: 'POST' }
        );
        result = await mailRes.json();
        break;

      case 'cache_warm':
        // Warm critical caches
        const cacheRes = await fetch(
          new URL('/cron/cache-warm', env.BASE_URL || 'http://localhost:8788').toString(),
          { method: 'POST' }
        );
        result = await cacheRes.json();
        break;

      case 'partition_maint':
        // Maintain partitions
        const partRes = await sb.rpc('maintain_partitions');
        result = { maintained: true, ...partRes };
        break;

      case 'archive':
        // Archive old data
        const archiveRes = await fetch(
          new URL('/cron/archive-old', env.BASE_URL || 'http://localhost:8788').toString(),
          { method: 'POST' }
        );
        result = await archiveRes.json();
        break;

      case 'security_scan':
        // Trigger security scan (platform only)
        if (env.GH_PAT) {
          const scanRes = await fetch(
            'https://api.github.com/repos/YOUR_ORG/YOUR_REPO/actions/workflows/security.yml/dispatches',
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${env.GH_PAT}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ ref: 'main' })
            }
          );
          result = { triggered: scanRes.ok };
        } else {
          throw new Error('GitHub PAT not configured');
        }
        break;

      default:
        throw new Error(`Unknown job type: ${job.type}`);
    }

    await completeRun('success', `Job completed successfully`, result);
    return { ok: true, message: 'Job completed', output: result };

  } catch (error: any) {
    const errorMessage = error.message || String(error);
    await completeRun('fail', errorMessage);
    return { ok: false, message: errorMessage };
  }
}
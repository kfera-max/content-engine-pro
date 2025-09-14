import { supabaseAdmin } from '../_supabase';
import { dispatchJob } from '../_jobs';
import { Env } from '../_supabase';

// Main automation heartbeat (runs every minute)
export const onScheduled: PagesFunction<Env> = async ({ env }) => {
  const sb = supabaseAdmin(env);
  const startTime = Date.now();

  try {
    // Get due jobs
    const { data: dueJobs, error: fetchError } = await sb
      .rpc('run_due_jobs');

    if (fetchError) {
      console.error('Failed to fetch due jobs:', fetchError);
      return new Response(JSON.stringify({
        error: 'FETCH_ERROR',
        message: fetchError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!dueJobs || dueJobs.length === 0) {
      return Response.json({
        message: 'No jobs due',
        checked_at: new Date().toISOString()
      });
    }

    // Limit concurrent executions to prevent overload
    const maxConcurrent = 10;
    const jobsToRun = dueJobs.slice(0, maxConcurrent);

    // Dispatch jobs in parallel
    const results = await Promise.allSettled(
      jobsToRun.map(async (jobRef) => {
        // Fetch full job details
        const { data: job } = await sb
          .from('automation_jobs')
          .select('*')
          .eq('id', jobRef.job_id)
          .single();

        if (!job) {
          return { job_id: jobRef.job_id, error: 'Job not found' };
        }

        // Dispatch the job
        const result = await dispatchJob(env, job);
        return {
          job_id: job.id,
          type: job.type,
          tenant_id: job.tenant_id,
          ...result
        };
      })
    );

    // Count successes and failures
    const summary = results.reduce((acc, result) => {
      if (result.status === 'fulfilled' && result.value.ok) {
        acc.successful++;
      } else {
        acc.failed++;
      }
      return acc;
    }, { successful: 0, failed: 0 });

    // Log heartbeat execution
    await sb
      .from('automation_job_runs')
      .insert({
        job_id: '00000000-0000-0000-0000-000000000000', // System job
        status: 'success',
        started_at: new Date(startTime).toISOString(),
        finished_at: new Date().toISOString(),
        duration_ms: Date.now() - startTime,
        message: `Processed ${jobsToRun.length} jobs: ${summary.successful} successful, ${summary.failed} failed`,
        output: { results, summary }
      });

    return Response.json({
      processed: jobsToRun.length,
      summary,
      duration_ms: Date.now() - startTime
    });

  } catch (error) {
    console.error('Automation heartbeat error:', error);

    // Log error
    await sb
      .from('automation_job_runs')
      .insert({
        job_id: '00000000-0000-0000-0000-000000000000',
        status: 'fail',
        started_at: new Date(startTime).toISOString(),
        finished_at: new Date().toISOString(),
        duration_ms: Date.now() - startTime,
        message: String(error)
      });

    return new Response(JSON.stringify({
      error: 'HEARTBEAT_ERROR',
      message: String(error)
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
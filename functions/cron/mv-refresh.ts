import { supabaseAdmin } from '../_supabase';
import { Env } from '../_supabase';

// Cron job to refresh materialized views
export const onScheduled: PagesFunction<Env> = async ({ env }) => {
  const sb = supabaseAdmin(env);
  const startTime = Date.now();

  try {
    // Refresh all materialized views concurrently
    const { error } = await sb.rpc('refresh_all_materialized_views');

    if (error) {
      console.error('MV refresh error:', error);

      // Log failure
      await sb
        .from('automation_job_runs')
        .insert({
          job_id: '00000000-0000-0000-0000-000000000000',
          status: 'fail',
          started_at: new Date(startTime).toISOString(),
          finished_at: new Date().toISOString(),
          duration_ms: Date.now() - startTime,
          message: error.message
        });

      return new Response(JSON.stringify({
        error: 'MV_REFRESH_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Log success
    await sb
      .from('automation_job_runs')
      .insert({
        job_id: '00000000-0000-0000-0000-000000000000',
        status: 'success',
        started_at: new Date(startTime).toISOString(),
        finished_at: new Date().toISOString(),
        duration_ms: Date.now() - startTime,
        message: 'All materialized views refreshed successfully'
      });

    return Response.json({
      success: true,
      duration_ms: Date.now() - startTime
    });

  } catch (error) {
    console.error('MV refresh error:', error);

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
      error: 'INTERNAL_ERROR',
      message: 'Failed to refresh materialized views'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
import type { ScheduledEvent } from '@cloudflare/workers-types';
import type { Env } from '../_supabase';
import { supabaseAdmin } from '../_supabase';
import { dispatchJob } from '../_jobs';

export default async function(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
  console.log('Running automation job at', event.scheduledTime);

  // Get enabled automation jobs
  const sb = supabaseAdmin(env);
  const { data: jobs, error } = await sb
    .from('automation_jobs')
    .select('*')
    .eq('enabled', true);

  if (error) {
    console.error('Failed to fetch automation jobs:', error);
    return;
  }

  if (!jobs?.length) {
    console.log('No active automation jobs found');
    return;
  }

  // Dispatch all enabled jobs
  for (const job of jobs) {
    ctx.waitUntil(dispatchJob(env, job));
  }
}
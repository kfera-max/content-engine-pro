import type { ScheduledEvent } from '@cloudflare/workers-types';
import type { Env } from '../_supabase';
import { supabaseAdmin } from '../_supabase';

export default async function(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
  console.log('Refreshing materialized views at', event.scheduledTime);

  const sb = supabaseAdmin(env);

  try {
    // Refresh all materialized views
    const { error } = await sb.rpc('refresh_all_materialized_views');

    if (error) {
      console.error('Failed to refresh materialized views:', error);
      return;
    }

    console.log('Successfully refreshed materialized views');
  } catch (error) {
    console.error('Error refreshing materialized views:', error);
  }
}
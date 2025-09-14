import type { ScheduledEvent } from '@cloudflare/workers-types';
import type { Env } from '../_supabase';

export default async function(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
  console.log('Running daily job at', event.scheduledTime);

  const base = env.BASE_URL || 'http://localhost:8788';

  try {
    // Trigger daily cron endpoint
    const response = await fetch(new URL('/api/cron/daily', base).toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Cron-Secret': env.CRON_SECRET || 'internal-cron'
      }
    });

    if (!response.ok) {
      console.error('Daily cron failed:', response.status, await response.text());
      return;
    }

    console.log('Daily cron completed successfully');
  } catch (error) {
    console.error('Error running daily cron:', error);
  }
}
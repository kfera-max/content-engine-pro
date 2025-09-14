import type { ScheduledEvent } from '@cloudflare/workers-types';
import type { Env } from '../_supabase';

export default async function(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
  console.log('Running hourly job at', event.scheduledTime);

  const base = env.BASE_URL || 'http://localhost:8788';

  try {
    // Trigger hourly cron endpoint
    const response = await fetch(new URL('/api/cron/hourly', base).toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Cron-Secret': env.CRON_SECRET || 'internal-cron'
      }
    });

    if (!response.ok) {
      console.error('Hourly cron failed:', response.status, await response.text());
      return;
    }

    console.log('Hourly cron completed successfully');
  } catch (error) {
    console.error('Error running hourly cron:', error);
  }
}
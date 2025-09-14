import type { ScheduledEvent } from '@cloudflare/workers-types';
import type { Env } from '../_supabase';

export default async function(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
  console.log('Running archive-old job at', event.scheduledTime);

  const base = env.BASE_URL || 'http://localhost:8788';

  try {
    // Trigger archive-old cron endpoint
    const response = await fetch(new URL('/api/cron/archive-old', base).toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Cron-Secret': env.CRON_SECRET || 'internal-cron'
      }
    });

    if (!response.ok) {
      console.error('Archive-old cron failed:', response.status, await response.text());
      return;
    }

    console.log('Archive-old cron completed successfully');
  } catch (error) {
    console.error('Error running archive-old cron:', error);
  }
}
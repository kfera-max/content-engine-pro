import { Env } from './_supabase';

// Import all route handlers
import * as middleware from './_middleware';

// Import scheduled handlers
import automation from './scheduled/automation';
import mvRefresh from './scheduled/mv-refresh';
import hourly from './scheduled/hourly';
import daily from './scheduled/daily';
import archiveOld from './scheduled/archive-old';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Handle static assets
    if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/functions/')) {
      // Try to serve from assets
      return env.ASSETS.fetch(request);
    }

    // Apply middleware
    const context = {
      request,
      env,
      next: async () => {
        // Route to appropriate handler based on path
        const pathSegments = url.pathname.split('/').filter(Boolean);

        if (pathSegments[0] !== 'api') {
          return new Response('Not Found', { status: 404 });
        }

        // Dynamic import based on path
        try {
          const modulePath = pathSegments.slice(1).join('/');
          const handler = await import(`./${pathSegments[0]}/${modulePath}.ts`);

          // Call the appropriate method handler
          const method = request.method.toLowerCase();
          const methodHandler = handler[`onRequest${method.charAt(0).toUpperCase()}${method.slice(1)}`]
            || handler.onRequest
            || handler.default;

          if (methodHandler) {
            return await methodHandler({ request, env, ctx });
          }

          return new Response('Method Not Allowed', { status: 405 });
        } catch (error) {
          console.error('Route handler error:', error);
          return new Response('Internal Server Error', { status: 500 });
        }
      }
    };

    // Apply middleware
    return middleware.onRequest(context);
  },

  // Scheduled handler for cron jobs
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    // Route to appropriate scheduled handler based on cron expression
    const cronHandlers: Record<string, string> = {
      '* * * * *': 'automation',
      '*/5 * * * *': 'mv-refresh',
      '0 * * * *': 'hourly',
      '0 2 * * *': 'daily',
      '0 2 * * 1': 'archive-old'
    };

    const handlerName = cronHandlers[event.cron];

    // Static handler mapping
    const handlers: Record<string, (e: ScheduledEvent, env: Env, ctx: ExecutionContext) => Promise<void>> = {
      'automation': automation,
      'mv-refresh': mvRefresh,
      'hourly': hourly,
      'daily': daily,
      'archive-old': archiveOld
    };

    const handler = handlerName && handlers[handlerName];
    if (handler) {
      try {
        await handler(event, env, ctx);
      } catch (error) {
        console.error(`Scheduled handler error for ${handlerName}:`, error);
      }
    }
  }
};
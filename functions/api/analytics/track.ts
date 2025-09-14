/**
 * Cloudflare Worker for Analytics Tracking
 * Stores analytics data in KV storage
 */

export interface Env {
  ANALYTICS_KV: KVNamespace;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const data = await request.json();
    const { type, data: eventData, timestamp, url, userAgent } = data;

    // Generate unique key for this event
    const eventKey = `event_${timestamp}_${Math.random().toString(36).substr(2, 9)}`;

    // Store in KV
    await env.ANALYTICS_KV.put(
      eventKey,
      JSON.stringify({
        type,
        data: eventData,
        timestamp,
        url,
        userAgent,
        ip: request.headers.get('CF-Connecting-IP'),
        country: request.headers.get('CF-IPCountry'),
        createdAt: new Date().toISOString()
      }),
      {
        expirationTtl: 60 * 60 * 24 * 30 // 30 days
      }
    );

    // Also store in daily aggregates
    const dateKey = new Date().toISOString().split('T')[0];
    const dailyKey = `daily_${dateKey}_${type}`;

    const existing = await env.ANALYTICS_KV.get(dailyKey);
    const dailyData = existing ? JSON.parse(existing) : { count: 0, events: [] };

    dailyData.count++;
    dailyData.events.push(eventKey);

    await env.ANALYTICS_KV.put(
      dailyKey,
      JSON.stringify(dailyData),
      {
        expirationTtl: 60 * 60 * 24 * 90 // 90 days for aggregates
      }
    );

    return new Response(JSON.stringify({ success: true, key: eventKey }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Analytics tracking error:', error);
    return new Response(JSON.stringify({ error: 'Failed to track event' }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }
};
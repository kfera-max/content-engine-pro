import { supabaseAdmin } from '../../_supabase';
import { Env } from '../../_supabase';

// GET /api/monitor/health - Health check endpoint
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const checks = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    checks: {
      api: 'healthy',
      database: 'unknown',
      storage: 'unknown',
      realtime: 'unknown',
      ai_providers: 'unknown'
    },
    metrics: {
      response_time_ms: 0,
      memory_usage_mb: 0,
      cpu_usage_percent: 0
    },
    version: env.APP_VERSION || '1.0.0',
    environment: env.ENVIRONMENT || 'production'
  };

  const startTime = Date.now();

  try {
    const sb = supabaseAdmin(env);

    // Check database connectivity
    try {
      const { error } = await sb
        .from('tenants')
        .select('id')
        .limit(1);

      checks.checks.database = error ? 'unhealthy' : 'healthy';
    } catch (err) {
      checks.checks.database = 'unhealthy';
      checks.status = 'degraded';
    }

    // Check storage
    try {
      const { error } = await sb.storage
        .from('uploads')
        .list('', { limit: 1 });

      checks.checks.storage = error ? 'unhealthy' : 'healthy';
    } catch (err) {
      checks.checks.storage = 'unhealthy';
      checks.status = 'degraded';
    }

    // Check AI providers
    try {
      const geminiHealthy = !!env.GEMINI_API_KEY;
      const vertexHealthy = !!env.GCP_SERVICE_ACCOUNT;

      checks.checks.ai_providers = (geminiHealthy || vertexHealthy) ? 'healthy' : 'unhealthy';
    } catch (err) {
      checks.checks.ai_providers = 'unhealthy';
      checks.status = 'degraded';
    }

    // Calculate response time
    checks.metrics.response_time_ms = Date.now() - startTime;

    // Store health metrics
    if (checks.status === 'healthy') {
      await sb
        .from('system_metrics')
        .insert({
          metric_type: 'health',
          metric_name: 'api_health_check',
          metric_value: 1,
          unit: 'boolean',
          tags: {
            environment: checks.environment,
            version: checks.version
          }
        })
        .catch(err => console.error('Failed to store health metrics:', err));
    }

    // Return appropriate status code
    const statusCode = checks.status === 'healthy' ? 200 : 503;

    return new Response(JSON.stringify(checks), {
      status: statusCode,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });

  } catch (error) {
    console.error('Health check error:', error);
    checks.status = 'unhealthy';
    checks.metrics.response_time_ms = Date.now() - startTime;

    return new Response(JSON.stringify(checks), {
      status: 503,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
  }
};

// GET /api/monitor/metrics - Get system metrics
export const onRequestGet_metrics: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const url = new URL(request.url);
    const metric_type = url.searchParams.get('type');
    const period = url.searchParams.get('period') || 'hour';
    const limit = parseInt(url.searchParams.get('limit') || '100');

    const sb = supabaseAdmin(env);

    // Calculate time range based on period
    const now = new Date();
    const startTime = new Date();

    switch (period) {
      case 'minute':
        startTime.setMinutes(startTime.getMinutes() - 60);
        break;
      case 'hour':
        startTime.setHours(startTime.getHours() - 24);
        break;
      case 'day':
        startTime.setDate(startTime.getDate() - 7);
        break;
      case 'week':
        startTime.setDate(startTime.getDate() - 28);
        break;
      case 'month':
        startTime.setMonth(startTime.getMonth() - 12);
        break;
    }

    // Query metrics
    let query = sb
      .from('system_metrics')
      .select('*')
      .gte('timestamp', startTime.toISOString())
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (metric_type) {
      query = query.eq('metric_type', metric_type);
    }

    const { data: metrics, error } = await query;

    if (error) {
      console.error('Metrics query error:', error);
      return new Response(JSON.stringify({
        error: 'QUERY_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Aggregate metrics by type
    const aggregated = metrics?.reduce((acc, metric) => {
      const key = `${metric.metric_type}_${metric.metric_name}`;
      if (!acc[key]) {
        acc[key] = {
          type: metric.metric_type,
          name: metric.metric_name,
          unit: metric.unit,
          values: [],
          latest: metric.metric_value,
          average: 0,
          min: metric.metric_value,
          max: metric.metric_value
        };
      }

      acc[key].values.push({
        value: metric.metric_value,
        timestamp: metric.timestamp
      });

      acc[key].min = Math.min(acc[key].min, metric.metric_value);
      acc[key].max = Math.max(acc[key].max, metric.metric_value);

      return acc;
    }, {} as Record<string, any>) || {};

    // Calculate averages
    Object.values(aggregated).forEach((metric: any) => {
      const sum = metric.values.reduce((s: number, v: any) => s + v.value, 0);
      metric.average = sum / metric.values.length;
    });

    return Response.json({
      period,
      time_range: {
        from: startTime.toISOString(),
        to: now.toISOString()
      },
      metrics: Object.values(aggregated)
    });

  } catch (error) {
    console.error('Metrics error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch metrics'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
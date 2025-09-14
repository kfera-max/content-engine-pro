import { supabaseAdmin } from '../../_supabase';
import { requireUser } from '../../_auth';
import { canModuleAction } from '../../_rbac';
import { getJSON, setJSON, Key, CacheEnv, cacheAside } from '../../_cache';

// GET /api/analytics/summary - Get analytics summary with KV caching
export const onRequestGet: PagesFunction<CacheEnv> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);

    const tenant_id = url.searchParams.get('tenant_id');
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const refresh = url.searchParams.get('refresh') === 'true';

    if (!tenant_id || !from || !to) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'tenant_id, from, and to parameters are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if user has analytics viewer permission
    const hasPermission = await canModuleAction(
      env,
      user.id,
      tenant_id,
      'analytics',
      ['viewer', 'analyst']
    );

    if (!hasPermission) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'You need analytics viewer permission to access summary'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);
    const cacheKey = Key.summary(tenant_id, from, to);

    // Skip cache if refresh requested
    if (refresh) {
      await env.ANALYTICS_KV.delete(cacheKey);
    }

    // Use cache-aside pattern
    const { data, cached } = await cacheAside(
      env,
      cacheKey,
      async () => {
        // Try materialized view first
        let { data: mvData, error: mvError } = await sb
          .from('mv_analytics_daily')
          .select('*')
          .eq('tenant_id', tenant_id)
          .gte('day', from)
          .lte('day', to)
          .order('day');

        if (mvError || !mvData) {
          // Fallback to regular table
          const { data: regularData, error: regularError } = await sb
            .from('analytics_daily')
            .select('*')
            .eq('tenant_id', tenant_id)
            .gte('day', from)
            .lte('day', to)
            .order('day');

          if (regularError) {
            throw regularError;
          }
          return regularData || [];
        }

        return mvData;
      },
      300 // 5 min TTL
    );

    // Calculate aggregates
    const totals = data.reduce((acc, row) => ({
      page_views: acc.page_views + (row.page_views || 0),
      visitors: acc.visitors + (row.visitors || 0),
      sessions: acc.sessions + (row.sessions || 0),
      bounce_rate: 0 // Will calculate average
    }), {
      page_views: 0,
      visitors: 0,
      sessions: 0,
      bounce_rate: 0
    });

    if (data.length > 0) {
      const avgBounceRate = data.reduce((sum, row) =>
        sum + (row.bounce_rate || 0), 0) / data.length;
      totals.bounce_rate = Math.round(avgBounceRate * 100) / 100;
    }

    // Log the query
    await sb
      .from('audit_logs')
      .insert({
        tenant_id,
        performed_by_user_id: user.id,
        action_type: 'analytics.summary_query',
        action_category: 'module',
        resource_type: 'analytics_summary',
        status: 'success',
        metadata: {
          date_range: { from, to },
          cached,
          row_count: data.length,
          cache_key: cacheKey
        }
      });

    return Response.json({
      rows: data,
      totals,
      cached,
      date_range: { from, to }
    });

  } catch (error) {
    console.error('Analytics summary error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch analytics summary'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
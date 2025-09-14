import { supabaseAdmin } from '../../../_supabase';
import { requireUser } from '../../../_auth';
import { canModuleAction } from '../../../_rbac';
import { Env } from '../../../_supabase';

// GET /api/analytics/funnel/get - Get funnel analysis data
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);

    const funnel_id = url.searchParams.get('funnel_id');
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const refresh = url.searchParams.get('refresh') === 'true';

    if (!funnel_id || !from || !to) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'funnel_id, from, and to parameters are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Get funnel details
    const { data: funnel, error: funnelError } = await sb
      .from('analytics_funnels')
      .select('tenant_id, name')
      .eq('id', funnel_id)
      .single();

    if (funnelError || !funnel) {
      return new Response(JSON.stringify({
        error: 'NOT_FOUND',
        message: 'Funnel not found'
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if user has analytics viewer or analyst permission
    const hasPermission = await canModuleAction(
      env,
      user.id,
      funnel.tenant_id,
      'analytics',
      ['viewer', 'analyst']
    );

    if (!hasPermission) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'You need analytics viewer permission to access funnel data'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Refresh data if requested
    if (refresh) {
      const { error: rollupError } = await sb.rpc('funnel_rollup_attr', {
        p_funnel: funnel_id,
        p_from: from,
        p_to: to
      });

      if (rollupError) {
        console.error('Funnel rollup error:', rollupError);
        // Continue even if rollup fails - use existing data
      }
    }

    // Get funnel steps
    const { data: steps, error: stepsError } = await sb
      .from('analytics_funnel_steps')
      .select('*')
      .eq('funnel_id', funnel_id)
      .order('step_order');

    if (stepsError) {
      console.error('Failed to fetch funnel steps:', stepsError);
      return new Response(JSON.stringify({
        error: 'FETCH_ERROR',
        message: stepsError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get funnel data
    const { data: funnelData, error: dataError } = await sb
      .from('analytics_funnels_daily')
      .select('*')
      .eq('funnel_id', funnel_id)
      .gte('day', from)
      .lte('day', to)
      .order('day')
      .order('step_order');

    if (dataError) {
      console.error('Failed to fetch funnel data:', dataError);
      return new Response(JSON.stringify({
        error: 'FETCH_ERROR',
        message: dataError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Group data by day
    const dataByDay: Record<string, any[]> = {};
    for (const row of funnelData || []) {
      if (!dataByDay[row.day]) {
        dataByDay[row.day] = [];
      }
      dataByDay[row.day].push(row);
    }

    // Calculate overall conversion
    let overallConversion = 0;
    if (funnelData && funnelData.length > 0) {
      const firstStepTotal = funnelData
        .filter(d => d.step_order === 1)
        .reduce((sum, d) => sum + d.users, 0);

      const lastStep = Math.max(...steps.map(s => s.step_order));
      const lastStepTotal = funnelData
        .filter(d => d.step_order === lastStep)
        .reduce((sum, d) => sum + d.users, 0);

      if (firstStepTotal > 0) {
        overallConversion = Math.round((lastStepTotal / firstStepTotal) * 100 * 100) / 100;
      }
    }

    // Log the query
    await sb
      .from('audit_logs')
      .insert({
        tenant_id: funnel.tenant_id,
        performed_by_user_id: user.id,
        action_type: 'analytics.funnel_query',
        action_category: 'module',
        resource_type: 'analytics_funnel',
        resource_id: funnel_id,
        status: 'success',
        metadata: {
          funnel_name: funnel.name,
          date_range: { from, to },
          refresh
        }
      });

    return Response.json({
      funnel: {
        id: funnel_id,
        name: funnel.name,
        steps: steps || []
      },
      data: dataByDay,
      summary: {
        date_range: { from, to },
        total_days: Object.keys(dataByDay).length,
        overall_conversion: overallConversion
      }
    });

  } catch (error) {
    console.error('Funnel query error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to query funnel data'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
import { supabaseAnon, getTenantId, Env } from '../../_supabase';

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    // Get tenant ID from request
    const tenantId = await getTenantId(request, env);
    if (!tenantId) {
      return new Response(JSON.stringify({ error: 'TENANT_NOT_FOUND' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Create Supabase client
    const supabase = supabaseAnon(env);

    // Fetch tenant module capabilities
    // Using a view that joins modules and tenant_modules
    const { data: capabilities, error } = await supabase
      .from('tenant_module_capabilities')
      .select(`
        module_key,
        module_name,
        module_category,
        module_icon,
        status,
        visible,
        config,
        features,
        installed_at,
        disabled_at
      `)
      .eq('tenant_id', tenantId);

    if (error) {
      console.error('Failed to fetch capabilities:', error);

      // Fallback to default capabilities if table doesn't exist yet
      if (error.code === '42P01') { // table does not exist
        return Response.json({
          tenantId,
          capabilities: [
            {
              module_key: 'contentEngine',
              module_name: 'Content Engine',
              module_category: 'content',
              module_icon: '📝',
              status: 'enabled',
              visible: true,
              config: {},
              features: ['realtime-generation', 'trend-analysis']
            },
            {
              module_key: 'aiConsultant',
              module_name: 'AI Business Consultant',
              module_category: 'ai',
              module_icon: '🤖',
              status: 'enabled',
              visible: true,
              config: {},
              features: ['document-upload', 'file-analysis']
            },
            {
              module_key: 'youtubeAnalyzer',
              module_name: 'YouTube Analyzer',
              module_category: 'analytics',
              module_icon: '📺',
              status: 'disabled',
              visible: true,
              config: {},
              features: []
            },
            {
              module_key: 'viralShorts',
              module_name: 'Viral Shorts Generator',
              module_category: 'social',
              module_icon: '🎬',
              status: 'disabled',
              visible: true,
              config: {},
              features: []
            }
          ],
          timestamp: new Date().toISOString()
        });
      }

      return new Response(JSON.stringify({
        error: 'CAPABILITIES_FETCH_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Transform data for frontend consumption
    const formattedCapabilities = (capabilities || []).map(cap => ({
      moduleKey: cap.module_key,
      moduleName: cap.module_name,
      category: cap.module_category,
      icon: cap.module_icon,
      enabled: cap.status === 'enabled',
      visible: cap.visible,
      config: cap.config || {},
      features: cap.features || [],
      installedAt: cap.installed_at,
      disabledAt: cap.disabled_at
    }));

    return Response.json({
      tenantId,
      capabilities: formattedCapabilities,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Unexpected error in capabilities endpoint:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
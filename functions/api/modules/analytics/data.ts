import { supabaseAdmin } from '../../../_supabase';
import { requireUser } from '../../../_auth';
import { Env } from '../../../_supabase';
import { format, eachDayOfInterval, startOfDay, endOfDay } from 'date-fns';

// GET /api/modules/analytics/data - Get analytics data
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);

    const tenant_id = url.searchParams.get('tenant_id');
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');

    if (!tenant_id) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Tenant ID is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Verify user has access to tenant
    const { data: member } = await sb
      .from('tenant_members')
      .select('role')
      .eq('tenant_id', tenant_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!member) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Access denied to this tenant'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if Analytics module is enabled for this tenant
    const { data: moduleEnabled } = await sb
      .from('tenant_modules')
      .select('status')
      .eq('tenant_id', tenant_id)
      .eq('module_key', 'analytics')
      .maybeSingle();

    if (!moduleEnabled || moduleEnabled.status !== 'enabled') {
      return new Response(JSON.stringify({
        error: 'MODULE_DISABLED',
        message: 'Analytics module is not enabled for this tenant'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Generate mock analytics data (in production, this would query real analytics data)
    const fromDate = from ? new Date(from) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const toDate = to ? new Date(to) : new Date();

    const days = eachDayOfInterval({ start: fromDate, end: toDate });

    // Generate page views data
    const pageViews = days.map(day => ({
      date: format(day, 'yyyy-MM-dd'),
      views: Math.floor(Math.random() * 1000) + 500,
      unique: Math.floor(Math.random() * 500) + 200
    }));

    // Generate events data
    const events = [
      { name: 'button_click', count: Math.floor(Math.random() * 500) + 100 },
      { name: 'form_submit', count: Math.floor(Math.random() * 200) + 50 },
      { name: 'video_play', count: Math.floor(Math.random() * 300) + 80 },
      { name: 'download', count: Math.floor(Math.random() * 150) + 30 },
      { name: 'share', count: Math.floor(Math.random() * 100) + 20 }
    ];

    // Generate conversion funnel data
    const conversions = [
      { step: 'Landing Page', users: 10000 },
      { step: 'Sign Up', users: 3500 },
      { step: 'Verification', users: 2800 },
      { step: 'First Action', users: 1200 },
      { step: 'Purchase', users: 450 }
    ];

    // Generate user sessions by hour
    const userSessions = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      sessions: Math.floor(Math.random() * 200) + 50,
      newUsers: Math.floor(Math.random() * 50) + 10
    }));

    // Generate top pages
    const topPages = [
      { path: '/', title: 'Home', views: 5432 },
      { path: '/products', title: 'Products', views: 3210 },
      { path: '/about', title: 'About Us', views: 2145 },
      { path: '/blog', title: 'Blog', views: 1876 },
      { path: '/contact', title: 'Contact', views: 987 }
    ];

    // Generate top referrers
    const topReferrers = [
      { source: 'google', medium: 'organic', visits: 4521 },
      { source: 'facebook.com', medium: 'referral', visits: 2134 },
      { source: 'twitter.com', medium: 'social', visits: 1567 },
      { source: 'linkedin.com', medium: 'social', visits: 892 },
      { source: 'direct', medium: 'none', visits: 3456 }
    ];

    // Generate device types
    const deviceTypes = [
      { name: 'Desktop', value: 55 },
      { name: 'Mobile', value: 35 },
      { name: 'Tablet', value: 10 }
    ];

    // Calculate summary statistics
    const totalPageViews = pageViews.reduce((sum, day) => sum + day.views, 0);
    const uniqueVisitors = pageViews.reduce((sum, day) => sum + day.unique, 0);
    const avgSessionDuration = 185; // seconds
    const bounceRate = 42.5; // percentage
    const conversionRate = 4.5; // percentage

    // Log analytics query
    await sb
      .from('audit_logs')
      .insert({
        tenant_id,
        performed_by_user_id: user.id,
        action_type: 'analytics.query',
        action_category: 'module',
        status: 'success',
        metadata: {
          date_range: {
            from: fromDate.toISOString(),
            to: toDate.toISOString()
          }
        }
      })
      .catch(err => console.error('Audit log error:', err));

    return Response.json({
      pageViews,
      events,
      conversions,
      userSessions,
      topPages,
      topReferrers,
      deviceTypes,
      summary: {
        totalPageViews,
        uniqueVisitors,
        avgSessionDuration,
        bounceRate,
        conversionRate
      }
    });

  } catch (error) {
    console.error('Analytics data error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch analytics data'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// POST /api/modules/analytics/track - Track analytics events
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const body = await request.json();

    const {
      tenant_id,
      event_type,
      event_name,
      properties = {},
      page_url,
      page_title,
      referrer,
      user_agent = request.headers.get('User-Agent'),
      ip_address = request.headers.get('CF-Connecting-IP')
    } = body;

    if (!tenant_id || !event_type || !event_name) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'tenant_id, event_type, and event_name are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Verify module is enabled
    const { data: moduleEnabled } = await sb
      .from('tenant_modules')
      .select('status')
      .eq('tenant_id', tenant_id)
      .eq('module_key', 'analytics')
      .maybeSingle();

    if (!moduleEnabled || moduleEnabled.status !== 'enabled') {
      return new Response(JSON.stringify({
        error: 'MODULE_DISABLED',
        message: 'Analytics module is not enabled'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Store analytics event (in production, this would go to a proper analytics database)
    const { error } = await sb
      .from('audit_logs')
      .insert({
        tenant_id,
        performed_by_user_id: user.id,
        action_type: `analytics.${event_type}`,
        action_category: 'module',
        status: 'success',
        ip_address,
        user_agent,
        metadata: {
          event_name,
          properties,
          page_url,
          page_title,
          referrer,
          timestamp: new Date().toISOString()
        }
      });

    if (error) {
      console.error('Analytics tracking error:', error);
      return new Response(JSON.stringify({
        error: 'TRACKING_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return Response.json({
      success: true,
      tracked: {
        event_type,
        event_name,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Analytics tracking error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to track analytics event'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
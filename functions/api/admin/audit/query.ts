import { supabaseAdmin } from '../../../_supabase';
import { requireUser } from '../../../_auth';
import { Env } from '../../../_supabase';

// GET /api/admin/audit/query - Query audit logs with filters
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const url = new URL(request.url);

    // Parse query parameters
    const tenant_id = url.searchParams.get('tenant_id');
    const user_id = url.searchParams.get('user_id');
    const action_type = url.searchParams.get('action_type');
    const action_category = url.searchParams.get('action_category');
    const resource_type = url.searchParams.get('resource_type');
    const resource_id = url.searchParams.get('resource_id');
    const status = url.searchParams.get('status');
    const from_date = url.searchParams.get('from_date');
    const to_date = url.searchParams.get('to_date');
    const limit = parseInt(url.searchParams.get('limit') || '100');
    const offset = parseInt(url.searchParams.get('offset') || '0');
    const export_format = url.searchParams.get('export'); // csv, json

    const sb = supabaseAdmin(env);

    // Check if user is system admin
    const { data: isAdmin } = await sb.rpc('is_system_admin', {
      p_user_id: user.id
    });

    if (!isAdmin) {
      // Non-admins can only query their tenant's logs
      const { data: membership } = await sb
        .from('tenant_members')
        .select('tenant_id, role')
        .eq('user_id', user.id)
        .single();

      if (!membership || membership.role !== 'owner') {
        return new Response(JSON.stringify({
          error: 'FORBIDDEN',
          message: 'Only tenant owners and system admins can access audit logs'
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Force tenant_id filter for non-admins
      if (tenant_id && tenant_id !== membership.tenant_id) {
        return new Response(JSON.stringify({
          error: 'FORBIDDEN',
          message: 'You can only access audit logs for your own tenant'
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Build query
    let query = sb
      .from('audit_logs')
      .select(`
        *,
        users:performed_by_user_id(
          id,
          email,
          raw_user_meta_data->full_name
        ),
        tenants:tenant_id(
          id,
          name,
          slug
        )
      `, { count: 'exact' });

    // Apply filters
    if (tenant_id) query = query.eq('tenant_id', tenant_id);
    if (user_id) query = query.eq('performed_by_user_id', user_id);
    if (action_type) query = query.eq('action_type', action_type);
    if (action_category) query = query.eq('action_category', action_category);
    if (resource_type) query = query.eq('resource_type', resource_type);
    if (resource_id) query = query.eq('resource_id', resource_id);
    if (status) query = query.eq('status', status);
    if (from_date) query = query.gte('created_at', from_date);
    if (to_date) query = query.lte('created_at', to_date);

    // Apply ordering and pagination
    query = query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data: logs, error, count } = await query;

    if (error) {
      console.error('Audit log query error:', error);
      return new Response(JSON.stringify({
        error: 'QUERY_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Handle export formats
    if (export_format === 'csv') {
      const csv = convertToCSV(logs || []);
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="audit_logs_${Date.now()}.csv"`
        }
      });
    }

    // Return JSON response
    return Response.json({
      logs: logs || [],
      pagination: {
        total: count || 0,
        limit,
        offset,
        has_more: (count || 0) > offset + limit
      },
      filters_applied: {
        tenant_id,
        user_id,
        action_type,
        action_category,
        resource_type,
        resource_id,
        status,
        from_date,
        to_date
      }
    });

  } catch (error) {
    console.error('Audit query error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to query audit logs'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// POST /api/admin/audit/export - Export audit logs with advanced filters
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const body = await request.json();

    const {
      filters = {},
      format = 'json', // json, csv, xlsx
      date_range = 'last_30_days', // last_7_days, last_30_days, last_90_days, custom
      custom_from,
      custom_to,
      include_metadata = false
    } = body;

    const sb = supabaseAdmin(env);

    // Check admin status
    const { data: isAdmin } = await sb.rpc('is_system_admin', {
      p_user_id: user.id
    });

    if (!isAdmin) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Only system admins can export audit logs'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Calculate date range
    let fromDate = new Date();
    let toDate = new Date();

    switch (date_range) {
      case 'last_7_days':
        fromDate.setDate(fromDate.getDate() - 7);
        break;
      case 'last_30_days':
        fromDate.setDate(fromDate.getDate() - 30);
        break;
      case 'last_90_days':
        fromDate.setDate(fromDate.getDate() - 90);
        break;
      case 'custom':
        if (custom_from) fromDate = new Date(custom_from);
        if (custom_to) toDate = new Date(custom_to);
        break;
    }

    // Build comprehensive query
    let query = sb
      .from('audit_logs')
      .select(`
        id,
        tenant_id,
        performed_by_user_id,
        action_type,
        action_category,
        resource_type,
        resource_id,
        status,
        ip_address,
        user_agent,
        ${include_metadata ? 'metadata,' : ''}
        created_at,
        users:performed_by_user_id(
          email,
          raw_user_meta_data
        ),
        tenants:tenant_id(
          name,
          slug
        )
      `)
      .gte('created_at', fromDate.toISOString())
      .lte('created_at', toDate.toISOString());

    // Apply additional filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        query = query.eq(key, value);
      }
    });

    // Order by date
    query = query.order('created_at', { ascending: false });

    const { data: logs, error } = await query;

    if (error) {
      console.error('Export query error:', error);
      return new Response(JSON.stringify({
        error: 'EXPORT_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Format response based on requested format
    if (format === 'csv') {
      const csv = convertToCSV(logs || [], include_metadata);
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="audit_export_${Date.now()}.csv"`
        }
      });
    }

    // Return JSON
    return Response.json({
      export_id: `export_${Date.now()}`,
      total_records: logs?.length || 0,
      date_range: {
        from: fromDate.toISOString(),
        to: toDate.toISOString()
      },
      data: logs || []
    });

  } catch (error) {
    console.error('Export error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to export audit logs'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// Helper function to convert logs to CSV
function convertToCSV(logs: any[], includeMetadata = false): string {
  if (logs.length === 0) {
    return 'No data to export';
  }

  // Define headers
  const headers = [
    'Timestamp',
    'Tenant',
    'User',
    'Action Type',
    'Action Category',
    'Resource Type',
    'Resource ID',
    'Status',
    'IP Address',
    'User Agent'
  ];

  if (includeMetadata) {
    headers.push('Metadata');
  }

  // Build CSV rows
  const rows = logs.map(log => {
    const row = [
      log.created_at,
      log.tenants?.name || log.tenant_id || '',
      log.users?.email || log.performed_by_user_id || 'System',
      log.action_type || '',
      log.action_category || '',
      log.resource_type || '',
      log.resource_id || '',
      log.status || '',
      log.ip_address || '',
      log.user_agent || ''
    ];

    if (includeMetadata) {
      row.push(JSON.stringify(log.metadata || {}));
    }

    return row.map(cell => {
      // Escape quotes and wrap in quotes if contains comma
      const str = String(cell || '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }).join(',');
  });

  // Combine headers and rows
  return [headers.join(','), ...rows].join('\n');
}
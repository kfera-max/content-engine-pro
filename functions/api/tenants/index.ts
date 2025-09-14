import { supabaseAdmin } from '../../_supabase';
import { requireUser } from '../../_auth';
import { Env } from '../../_supabase';

// GET /api/tenants - List user's tenants
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const sb = supabaseAdmin(env);

    const { data, error } = await sb
      .from('tenants')
      .select(`
        id,
        name,
        slug,
        logo_url,
        created_at,
        tenant_members!inner(role, joined_at)
      `)
      .eq('tenant_members.user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to fetch tenants:', error);
      return new Response(JSON.stringify({
        error: 'FETCH_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Transform the response
    const tenants = data?.map(t => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      logoUrl: t.logo_url,
      role: t.tenant_members[0].role,
      joinedAt: t.tenant_members[0].joined_at,
      createdAt: t.created_at
    }));

    return Response.json({
      tenants: tenants || [],
      count: tenants?.length || 0
    });

  } catch (error) {
    console.error('Tenants fetch error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch tenants'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// POST /api/tenants - Create new tenant
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const { name, slug } = await request.json() as { name: string; slug?: string };

    if (!name) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Tenant name is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Generate slug if not provided
    const tenantSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    // Create tenant
    const { data: tenant, error: tenantError } = await sb
      .from('tenants')
      .insert({
        name,
        slug: tenantSlug
      })
      .select()
      .single();

    if (tenantError) {
      console.error('Failed to create tenant:', tenantError);
      return new Response(JSON.stringify({
        error: 'CREATE_FAILED',
        message: tenantError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Add user as owner
    const { error: memberError } = await sb
      .from('tenant_members')
      .insert({
        tenant_id: tenant.id,
        user_id: user.id,
        role: 'owner'
      });

    if (memberError) {
      console.error('Failed to add tenant member:', memberError);
      // Rollback tenant creation
      await sb.from('tenants').delete().eq('id', tenant.id);

      return new Response(JSON.stringify({
        error: 'MEMBER_ADD_FAILED',
        message: memberError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Initialize tenant modules
    await sb.rpc('initialize_tenant_modules', { p_tenant_id: tenant.id })
      .catch(err => console.warn('Module initialization warning:', err));

    // Audit log
    await sb
      .from('audit_logs')
      .insert({
        tenant_id: tenant.id,
        user_id: user.id,
        action_type: 'tenant.create',
        action_category: 'settings',
        resource_type: 'tenant',
        resource_id: tenant.id,
        resource_name: tenant.name,
        status: 'success',
        metadata: { slug: tenantSlug }
      })
      .catch(err => console.error('Audit log error:', err));

    return Response.json({
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
        role: 'owner',
        createdAt: tenant.created_at
      }
    });

  } catch (error) {
    console.error('Tenant creation error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to create tenant'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// PUT /api/tenants/:id - Update tenant
export const onRequestPut: PagesFunction<Env> = async ({ env, request, params }) => {
  try {
    const user = await requireUser(env, request);
    const tenantId = params.id as string;

    if (!tenantId) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Tenant ID is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { name, logoUrl, settings } = await request.json();
    const sb = supabaseAdmin(env);

    // Check permissions
    const { data: member } = await sb
      .from('tenant_members')
      .select('role')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .single();

    if (!member || !['owner', 'admin'].includes(member.role)) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'Insufficient permissions'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Update tenant
    const updateData: any = { updated_at: new Date().toISOString() };
    if (name !== undefined) updateData.name = name;
    if (logoUrl !== undefined) updateData.logo_url = logoUrl;
    if (settings !== undefined) updateData.settings = settings;

    const { data: tenant, error } = await sb
      .from('tenants')
      .update(updateData)
      .eq('id', tenantId)
      .select()
      .single();

    if (error) {
      return new Response(JSON.stringify({
        error: 'UPDATE_FAILED',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return Response.json({ tenant });

  } catch (error) {
    console.error('Tenant update error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to update tenant'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
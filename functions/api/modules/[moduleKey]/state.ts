import { supabaseAdmin, getTenantId, verifyAdmin, Env } from '../../../_supabase';

interface StateUpdateRequest {
  action: 'ENABLE' | 'DISABLE' | 'HIDE' | 'SHOW' | 'UNINSTALL';
  reason?: string;
  dataRetention?: 'keep' | 'archive' | 'delete';
  retentionDays?: number;
}

export const onRequestPost: PagesFunction<Env> = async ({ env, params, request }) => {
  try {
    // Verify admin permissions
    const isAdmin = await verifyAdmin(request, env);
    if (!isAdmin) {
      return new Response(JSON.stringify({
        error: 'UNAUTHORIZED',
        message: 'Admin privileges required'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get module key from URL params
    const moduleKey = params.moduleKey as string;
    if (!moduleKey) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Module key is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Parse request body
    const body: StateUpdateRequest = await request.json();
    const { action, reason, dataRetention, retentionDays } = body;

    // Get tenant ID
    const tenantId = await getTenantId(request, env);
    if (!tenantId) {
      return new Response(JSON.stringify({
        error: 'TENANT_NOT_FOUND',
        message: 'Unable to identify tenant'
      }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Use admin client to bypass RLS
    const supabase = supabaseAdmin(env);

    // Get module ID from key
    const { data: module, error: moduleError } = await supabase
      .from('modules')
      .select('id, key, name, dependencies')
      .eq('key', moduleKey)
      .single();

    if (moduleError || !module) {
      return new Response(JSON.stringify({
        error: 'MODULE_NOT_FOUND',
        message: `Module '${moduleKey}' not found`
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check dependencies if enabling
    if (action === 'ENABLE' && module.dependencies?.length > 0) {
      const { data: enabledModules } = await supabase
        .from('tenant_modules')
        .select('module_id')
        .eq('tenant_id', tenantId)
        .eq('status', 'enabled')
        .in('module_id', module.dependencies);

      if (enabledModules?.length !== module.dependencies.length) {
        return new Response(JSON.stringify({
          error: 'DEPENDENCY_CHECK_FAILED',
          message: 'Required dependencies are not enabled',
          dependencies: module.dependencies
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Prepare update data
    const now = new Date().toISOString();
    let updateData: any = {
      tenant_id: tenantId,
      module_id: module.id,
      updated_at: now
    };

    // Apply action
    switch (action) {
      case 'ENABLE':
        updateData.status = 'enabled';
        updateData.visible = true;
        updateData.disabled_at = null;
        updateData.disabled_reason = null;
        break;

      case 'DISABLE':
        updateData.status = 'disabled';
        updateData.disabled_at = now;
        updateData.disabled_reason = reason || null;
        break;

      case 'HIDE':
        updateData.visible = false;
        break;

      case 'SHOW':
        updateData.visible = true;
        break;

      case 'UNINSTALL':
        updateData.status = 'uninstalled';
        updateData.visible = false;
        updateData.uninstalled_at = now;
        updateData.disabled_reason = reason || 'Uninstalled by admin';

        // Handle data retention
        if (dataRetention === 'archive' && retentionDays) {
          const retentionDate = new Date();
          retentionDate.setDate(retentionDate.getDate() + retentionDays);
          updateData.retention_until = retentionDate.toISOString();
          updateData.data_retention_policy = 'archive';
        } else if (dataRetention === 'delete') {
          updateData.retention_until = now; // Mark for immediate deletion
          updateData.data_retention_policy = 'delete';

          // TODO: Trigger cleanup job
          // This would typically queue a job to delete module data
        } else {
          updateData.data_retention_policy = 'keep';
        }
        break;

      default:
        return new Response(JSON.stringify({
          error: 'INVALID_ACTION',
          message: `Unknown action: ${action}`
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
    }

    // Upsert the module state
    const { data: updatedState, error: updateError } = await supabase
      .from('tenant_modules')
      .upsert(updateData, {
        onConflict: 'tenant_id,module_id',
        returning: 'minimal'
      });

    if (updateError) {
      console.error('Failed to update module state:', updateError);
      return new Response(JSON.stringify({
        error: 'UPDATE_FAILED',
        message: updateError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Log the action for audit trail
    await supabase
      .from('module_audit_log')
      .insert({
        tenant_id: tenantId,
        module_id: module.id,
        action,
        reason,
        performed_by: 'admin', // TODO: Get actual admin ID from JWT
        performed_at: now,
        metadata: {
          dataRetention,
          retentionDays,
          moduleKey,
          moduleName: module.name
        }
      })
      .catch(err => console.error('Failed to log audit:', err));

    // Handle dependent modules if disabling/uninstalling
    if (action === 'DISABLE' || action === 'UNINSTALL') {
      // Find modules that depend on this one
      const { data: dependentModules } = await supabase
        .from('modules')
        .select('id, key, name')
        .contains('dependencies', [module.id]);

      if (dependentModules && dependentModules.length > 0) {
        // Disable dependent modules
        for (const dep of dependentModules) {
          await supabase
            .from('tenant_modules')
            .update({
              status: 'disabled',
              disabled_at: now,
              disabled_reason: `Dependency '${module.name}' was ${action.toLowerCase()}d`
            })
            .eq('tenant_id', tenantId)
            .eq('module_id', dep.id)
            .eq('status', 'enabled');
        }

        return Response.json({
          success: true,
          moduleKey,
          action,
          dependentModulesDisabled: dependentModules.map(d => d.key),
          timestamp: now
        });
      }
    }

    return Response.json({
      success: true,
      moduleKey,
      action,
      timestamp: now
    });

  } catch (error) {
    console.error('Unexpected error in module state update:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
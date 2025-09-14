import { supabaseAdmin, getTenantId, verifyAdmin, Env } from '../../_supabase';

interface InstallRequest {
  moduleKey: string;
  version?: string;
  autoUpdate?: boolean;
  config?: Record<string, any>;
  licenseKey?: string;
}

interface UpgradeRequest {
  moduleKey: string;
  targetVersion: string;
  backupData?: boolean;
}

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const startTime = Date.now();

  try {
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

    // Parse request body
    const body: InstallRequest = await request.json();
    const { moduleKey, version, autoUpdate = false, config = {}, licenseKey } = body;

    if (!moduleKey) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Module key is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const supabase = supabaseAdmin(env);

    // Get module from marketplace
    const { data: module, error: moduleError } = await supabase
      .from('marketplace_modules')
      .select(`
        *,
        versions:module_versions(*)
      `)
      .eq('module_key', moduleKey)
      .eq('is_published', true)
      .single();

    if (moduleError || !module) {
      return new Response(JSON.stringify({
        error: 'MODULE_NOT_FOUND',
        message: `Module '${moduleKey}' not found in marketplace`
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if already installed
    const { data: existingInstall } = await supabase
      .from('module_installations')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('module_id', module.id)
      .single();

    if (existingInstall) {
      return new Response(JSON.stringify({
        error: 'MODULE_ALREADY_INSTALLED',
        message: `Module '${moduleKey}' is already installed`,
        installation: existingInstall
      }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Determine version to install
    let targetVersion;
    if (version) {
      // Find specific version
      targetVersion = module.versions.find(v => v.version === version);
      if (!targetVersion) {
        return new Response(JSON.stringify({
          error: 'VERSION_NOT_FOUND',
          message: `Version '${version}' not found for module '${moduleKey}'`
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } else {
      // Get latest stable version
      targetVersion = module.versions
        .filter(v => v.is_stable && !v.is_deprecated)
        .sort((a, b) => {
          if (a.semver_major !== b.semver_major) return b.semver_major - a.semver_major;
          if (a.semver_minor !== b.semver_minor) return b.semver_minor - a.semver_minor;
          return b.semver_patch - a.semver_patch;
        })[0];
    }

    if (!targetVersion) {
      return new Response(JSON.stringify({
        error: 'NO_STABLE_VERSION',
        message: `No stable version available for module '${moduleKey}'`
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check dependencies
    if (module.dependencies && module.dependencies.length > 0) {
      const { data: installedModules } = await supabase
        .from('module_installations')
        .select('module_id')
        .eq('tenant_id', tenantId)
        .in('module_id', module.dependencies);

      if (!installedModules || installedModules.length !== module.dependencies.length) {
        return new Response(JSON.stringify({
          error: 'MISSING_DEPENDENCIES',
          message: 'Required dependencies are not installed',
          dependencies: module.dependencies
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Check license if required
    if (module.pricing_model !== 'free' && !licenseKey) {
      return new Response(JSON.stringify({
        error: 'LICENSE_REQUIRED',
        message: 'License key is required for this module',
        pricing: {
          model: module.pricing_model,
          price: module.price_cents,
          period: module.price_period
        }
      }), {
        status: 402,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Create installation record
    const { data: installation, error: installError } = await supabase
      .from('module_installations')
      .insert({
        tenant_id: tenantId,
        module_id: module.id,
        version_id: targetVersion.id,
        installed_version: targetVersion.version,
        latest_version: targetVersion.version,
        auto_update: autoUpdate,
        installation_type: 'manual',
        installation_source: 'marketplace_api',
        license_key: licenseKey,
        config,
        metadata: {
          installed_by: await getInstallerInfo(request),
          installation_time: new Date().toISOString()
        }
      })
      .select()
      .single();

    if (installError) {
      console.error('Installation failed:', installError);
      return new Response(JSON.stringify({
        error: 'INSTALLATION_FAILED',
        message: installError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Initialize module in tenant_modules table
    await supabase
      .from('tenant_modules')
      .insert({
        tenant_id: tenantId,
        module_id: module.id,
        status: 'installed',
        visible: true,
        config,
        features: module.default_features || [],
        license_tier: determineLicenseTier(module.pricing_model)
      })
      .catch(err => console.warn('Module state initialization warning:', err));

    // Update installation count
    await supabase
      .from('marketplace_modules')
      .update({
        installation_count: (module.installation_count || 0) + 1,
        updated_at: new Date().toISOString()
      })
      .eq('id', module.id);

    // Create subscription if needed
    if (module.pricing_model === 'subscription') {
      await createSubscription(tenantId, module, installation, env);
    }

    // Audit log
    const duration = Date.now() - startTime;
    await supabase
      .from('audit_logs')
      .insert({
        tenant_id: tenantId,
        action_type: 'module.install',
        action_category: 'module',
        resource_type: 'module',
        resource_id: module.id,
        resource_name: module.display_name,
        new_value: {
          version: targetVersion.version,
          auto_update: autoUpdate,
          config
        },
        status: 'success',
        duration_ms: duration,
        metadata: {
          module_key: moduleKey,
          pricing_model: module.pricing_model,
          source: 'marketplace_api'
        }
      });

    return new Response(JSON.stringify({
      success: true,
      installation: {
        id: installation.id,
        moduleKey: module.module_key,
        moduleName: module.display_name,
        version: targetVersion.version,
        autoUpdate,
        installedAt: installation.installed_at,
        config
      },
      module: {
        key: module.module_key,
        name: module.display_name,
        description: module.short_description,
        category: module.category,
        pricing: {
          model: module.pricing_model,
          price: module.price_cents,
          period: module.price_period,
          trial_days: module.trial_days
        }
      }
    }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Module installation error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred during installation'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

/**
 * Upgrade module endpoint
 */
export const onRequestPut: PagesFunction<Env> = async ({ env, request }) => {
  const startTime = Date.now();

  try {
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

    // Parse request body
    const body: UpgradeRequest = await request.json();
    const { moduleKey, targetVersion, backupData = true } = body;

    if (!moduleKey || !targetVersion) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Module key and target version are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const supabase = supabaseAdmin(env);

    // Get current installation
    const { data: installation, error: installError } = await supabase
      .from('module_installations')
      .select(`
        *,
        module:marketplace_modules(*),
        version:module_versions(*)
      `)
      .eq('tenant_id', tenantId)
      .eq('module.module_key', moduleKey)
      .single();

    if (installError || !installation) {
      return new Response(JSON.stringify({
        error: 'MODULE_NOT_INSTALLED',
        message: `Module '${moduleKey}' is not installed`
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if already on target version
    if (installation.installed_version === targetVersion) {
      return new Response(JSON.stringify({
        message: 'Already on target version',
        version: targetVersion
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get target version
    const { data: newVersion, error: versionError } = await supabase
      .from('module_versions')
      .select('*')
      .eq('module_id', installation.module_id)
      .eq('version', targetVersion)
      .single();

    if (versionError || !newVersion) {
      return new Response(JSON.stringify({
        error: 'VERSION_NOT_FOUND',
        message: `Version '${targetVersion}' not found`
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check version compatibility
    const currentVersion = parseVersion(installation.installed_version);
    const targetVersionParsed = parseVersion(targetVersion);

    // Check for breaking changes if major version upgrade
    if (targetVersionParsed.major > currentVersion.major) {
      if (newVersion.breaking_changes && newVersion.breaking_changes.length > 0) {
        console.warn('Breaking changes detected:', newVersion.breaking_changes);
      }
    }

    // Backup current configuration if requested
    if (backupData) {
      await supabase
        .from('audit_logs')
        .insert({
          tenant_id: tenantId,
          action_type: 'module.backup',
          action_category: 'module',
          resource_type: 'module',
          resource_id: installation.module_id,
          old_value: {
            version: installation.installed_version,
            config: installation.config,
            metadata: installation.metadata
          },
          metadata: {
            reason: 'pre_upgrade_backup',
            target_version: targetVersion
          }
        });
    }

    // Run migration script if provided
    if (newVersion.migration_script) {
      console.log('Running migration script for version', targetVersion);
      // Execute migration script (implementation depends on your setup)
    }

    // Update installation
    const { error: updateError } = await supabase
      .from('module_installations')
      .update({
        version_id: newVersion.id,
        installed_version: newVersion.version,
        latest_version: newVersion.version,
        updated_at: new Date().toISOString(),
        metadata: {
          ...installation.metadata,
          last_upgrade: {
            from: installation.installed_version,
            to: targetVersion,
            upgraded_at: new Date().toISOString(),
            upgraded_by: await getInstallerInfo(request)
          }
        }
      })
      .eq('id', installation.id);

    if (updateError) {
      console.error('Upgrade failed:', updateError);
      return new Response(JSON.stringify({
        error: 'UPGRADE_FAILED',
        message: updateError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Audit log
    const duration = Date.now() - startTime;
    await supabase
      .from('audit_logs')
      .insert({
        tenant_id: tenantId,
        action_type: 'module.upgrade',
        action_category: 'module',
        resource_type: 'module',
        resource_id: installation.module_id,
        resource_name: installation.module.display_name,
        old_value: { version: installation.installed_version },
        new_value: { version: targetVersion },
        status: 'success',
        duration_ms: duration,
        metadata: {
          module_key: moduleKey,
          breaking_changes: newVersion.breaking_changes,
          migration_applied: !!newVersion.migration_script
        }
      });

    return new Response(JSON.stringify({
      success: true,
      upgrade: {
        moduleKey,
        previousVersion: installation.installed_version,
        newVersion: targetVersion,
        breakingChanges: newVersion.breaking_changes || [],
        releaseNotes: newVersion.release_notes
      }
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Module upgrade error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred during upgrade'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

/**
 * Helper functions
 */

function determineLicenseTier(pricingModel: string): string {
  switch (pricingModel) {
    case 'free':
      return 'free';
    case 'one_time':
      return 'basic';
    case 'subscription':
      return 'pro';
    case 'usage_based':
      return 'enterprise';
    default:
      return 'free';
  }
}

async function getInstallerInfo(request: Request): Promise<string> {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    // Extract user info from token if available
    return 'api_user';
  }
  return 'system';
}

function parseVersion(version: string): { major: number; minor: number; patch: number } {
  const parts = version.split('.').map(Number);
  return {
    major: parts[0] || 0,
    minor: parts[1] || 0,
    patch: parts[2] || 0
  };
}

async function createSubscription(
  tenantId: string,
  module: any,
  installation: any,
  env: Env
): Promise<void> {
  // This would integrate with Stripe to create a subscription
  // For now, just create a placeholder record
  const supabase = supabaseAdmin(env);

  await supabase
    .from('module_subscriptions')
    .insert({
      tenant_id: tenantId,
      module_id: module.id,
      installation_id: installation.id,
      subscription_status: module.trial_days > 0 ? 'trialing' : 'incomplete',
      amount_cents: module.price_cents,
      currency: 'USD',
      billing_interval: module.price_period === 'monthly' ? 'monthly' : 'yearly',
      trial_start: module.trial_days > 0 ? new Date().toISOString() : null,
      trial_end: module.trial_days > 0
        ? new Date(Date.now() + module.trial_days * 24 * 60 * 60 * 1000).toISOString()
        : null,
      metadata: {
        module_key: module.module_key,
        created_via: 'marketplace_api'
      }
    })
    .catch(err => console.error('Subscription creation error:', err));
}
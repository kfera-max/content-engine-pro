import { supabaseAdmin } from '../_supabase';
import { Env } from '../_supabase';

// Cloudflare Cron trigger handler - Hourly jobs
export const onScheduled: PagesFunction<Env> = async ({ env, scheduledTime }) => {
  console.log(`Hourly cron job triggered at ${scheduledTime}`);
  const sb = supabaseAdmin(env);
  const results = {
    checkSubscriptions: false,
    processUsageAlerts: false,
    syncModuleVersions: false,
    errors: [] as string[]
  };

  try {
    // 1. Check subscription statuses and update module access
    const { data: expiredSubs, error: subError } = await sb
      .from('module_subscriptions')
      .select('*')
      .eq('subscription_status', 'active')
      .lt('current_period_end', new Date().toISOString());

    if (!subError && expiredSubs && expiredSubs.length > 0) {
      for (const sub of expiredSubs) {
        // Update subscription status
        await sb
          .from('module_subscriptions')
          .update({
            subscription_status: 'past_due',
            updated_at: new Date().toISOString()
          })
          .eq('id', sub.id);

        // Disable associated modules
        await sb
          .from('tenant_modules')
          .update({
            status: 'disabled',
            disabled_at: new Date().toISOString(),
            disabled_reason: 'Subscription expired'
          })
          .eq('tenant_id', sub.tenant_id)
          .eq('module_id', sub.module_id);
      }
      results.checkSubscriptions = true;
      console.log(`Processed ${expiredSubs.length} expired subscriptions`);
    }

    // 2. Send usage alerts for tenants approaching limits
    const { data: highUsage, error: usageError } = await sb
      .from('tenant_ai_config')
      .select('*')
      .gt('usage_limit_monthly', 0)
      .gte('usage_current', sb.raw('usage_limit_monthly * 0.8'));

    if (!usageError && highUsage && highUsage.length > 0) {
      for (const config of highUsage) {
        const usagePercent = Math.round((config.usage_current / config.usage_limit_monthly) * 100);

        // Log usage alert
        await sb
          .from('audit_logs')
          .insert({
            tenant_id: config.tenant_id,
            action_type: 'system.usage_alert',
            action_category: 'billing',
            status: 'success',
            metadata: {
              usage_current: config.usage_current,
              usage_limit: config.usage_limit_monthly,
              usage_percent: usagePercent
            }
          });

        // In production, send email notification here
      }
      results.processUsageAlerts = true;
      console.log(`Sent ${highUsage.length} usage alerts`);
    }

    // 3. Check for new module versions and notify
    const { data: modules, error: modError } = await sb
      .from('module_installations')
      .select(`
        *,
        marketplace_modules(
          module_key,
          display_name
        )
      `)
      .eq('auto_update', false)
      .lt('installed_version', sb.raw('latest_version'));

    if (!modError && modules && modules.length > 0) {
      for (const install of modules) {
        // Log update available
        await sb
          .from('audit_logs')
          .insert({
            tenant_id: install.tenant_id,
            action_type: 'module.update_available',
            action_category: 'module',
            resource_type: 'module',
            resource_id: install.module_id,
            metadata: {
              current_version: install.installed_version,
              latest_version: install.latest_version,
              module_key: install.marketplace_modules?.module_key
            }
          });
      }
      results.syncModuleVersions = true;
      console.log(`Found ${modules.length} modules with updates available`);
    }

    // Log cron execution
    await sb
      .from('audit_logs')
      .insert({
        tenant_id: '00000000-0000-0000-0000-000000000000',
        action_type: 'system.cron_hourly',
        action_category: 'settings',
        status: results.errors.length === 0 ? 'success' : 'partial',
        metadata: results
      })
      .catch(err => console.error('Cron audit log error:', err));

    return new Response(JSON.stringify({
      success: results.errors.length === 0,
      results
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Hourly cron job error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
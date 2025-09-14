import { supabaseAdmin } from '../_supabase';
import { Env } from '../_supabase';

// Cloudflare Cron trigger handler
export const onScheduled: PagesFunction<Env> = async ({ env, scheduledTime }) => {
  console.log(`Daily cron job triggered at ${scheduledTime}`);
  const sb = supabaseAdmin(env);
  const results = {
    cleanupModules: false,
    archiveAuditLogs: false,
    cleanupInvites: false,
    resetUsageCounters: false,
    errors: [] as string[]
  };

  try {
    // 1. Clean up retired modules with expired retention
    const { error: cleanupError } = await sb.rpc('cleanup_retired_modules');
    if (cleanupError) {
      console.error('Module cleanup error:', cleanupError);
      results.errors.push(`Module cleanup: ${cleanupError.message}`);
    } else {
      results.cleanupModules = true;
      console.log('Successfully cleaned up retired modules');
    }

    // 2. Archive old audit logs (older than 90 days)
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 90);

    const { data: oldLogs, error: fetchError } = await sb
      .from('audit_logs')
      .select('*')
      .lt('created_at', cutoffDate.toISOString())
      .limit(1000);

    if (!fetchError && oldLogs && oldLogs.length > 0) {
      // Archive to a separate table (if exists)
      // For now, just delete very old logs
      const { error: deleteError } = await sb
        .from('audit_logs')
        .delete()
        .lt('created_at', cutoffDate.toISOString());

      if (deleteError) {
        console.error('Audit log cleanup error:', deleteError);
        results.errors.push(`Audit log cleanup: ${deleteError.message}`);
      } else {
        results.archiveAuditLogs = true;
        console.log(`Archived ${oldLogs.length} audit logs`);
      }
    }

    // 3. Clean up expired invitations
    const { error: inviteError } = await sb
      .from('tenant_invites')
      .delete()
      .eq('accepted', false)
      .lt('expires_at', new Date().toISOString());

    if (inviteError) {
      console.error('Invite cleanup error:', inviteError);
      results.errors.push(`Invite cleanup: ${inviteError.message}`);
    } else {
      results.cleanupInvites = true;
      console.log('Successfully cleaned up expired invitations');
    }

    // 4. Reset monthly usage counters (on 1st of month)
    const today = new Date();
    if (today.getDate() === 1) {
      const { error: resetError } = await sb
        .from('tenant_ai_config')
        .update({ usage_current: 0 })
        .neq('usage_current', 0);

      if (resetError) {
        console.error('Usage reset error:', resetError);
        results.errors.push(`Usage reset: ${resetError.message}`);
      } else {
        results.resetUsageCounters = true;
        console.log('Successfully reset monthly usage counters');
      }
    }

    // 5. Log cron execution
    await sb
      .from('audit_logs')
      .insert({
        tenant_id: '00000000-0000-0000-0000-000000000000', // System tenant
        action_type: 'system.cron_daily',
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
    console.error('Cron job error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

interface RealtimeOptions {
  event?: '*' | 'INSERT' | 'UPDATE' | 'DELETE';
  schema?: string;
  table: string;
  filter?: string;
}

export function useRealtime(
  options: RealtimeOptions,
  callback: (payload: RealtimePostgresChangesPayload<any>) => void
) {
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    // Create unique channel name
    const channelName = `${options.table}_${Date.now()}`;

    // Set up subscription
    channelRef.current = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: options.event || '*',
          schema: options.schema || 'public',
          table: options.table,
          filter: options.filter
        },
        callback
      )
      .subscribe();

    // Cleanup
    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [options.table, options.filter, options.event]);

  return channelRef.current;
}

// Specific hooks for common subscriptions

export function useTenantModules(
  tenantId: string,
  onChange: (payload: any) => void
) {
  return useRealtime(
    {
      table: 'tenant_modules',
      filter: `tenant_id=eq.${tenantId}`
    },
    onChange
  );
}

export function useModuleSubscriptions(
  tenantId: string,
  onChange: (payload: any) => void
) {
  return useRealtime(
    {
      table: 'module_subscriptions',
      filter: `tenant_id=eq.${tenantId}`
    },
    onChange
  );
}

export function useTenantMembers(
  tenantId: string,
  onChange: (payload: any) => void
) {
  return useRealtime(
    {
      table: 'tenant_members',
      filter: `tenant_id=eq.${tenantId}`
    },
    onChange
  );
}

export function useAuditLogs(
  tenantId: string,
  onChange: (payload: any) => void
) {
  return useRealtime(
    {
      table: 'audit_logs',
      filter: `tenant_id=eq.${tenantId}`,
      event: 'INSERT' // Only listen for new logs
    },
    onChange
  );
}
import { Env } from './_supabase';

// Extend Env interface for KV namespace
export interface CacheEnv extends Env {
  ANALYTICS_KV: KVNamespace;
}

// Key generation patterns for consistent cache keys
export const Key = {
  // Analytics keys
  summary: (tenantId: string, from: string, to: string) =>
    `a:${tenantId}:sum:${from}_${to}:v1`,
  funnel: (funnelId: string, from: string, to: string) =>
    `a:funnel:${funnelId}:${from}_${to}:v1`,
  cohort: (tenantId: string, month: string) =>
    `a:${tenantId}:cohort:${month}:v1`,
  paths: (tenantId: string, day: string) =>
    `a:${tenantId}:paths:${day}:v1`,

  // Mailing keys
  segment: (segmentId: string) =>
    `m:segment:${segmentId}:v1`,
  campaign: (campaignId: string) =>
    `m:campaign:${campaignId}:v1`,

  // Permission matrix cache
  permissions: (tenantId: string) =>
    `p:${tenantId}:matrix:v1`,

  // Dashboard cache
  dashboard: (tenantId: string, type: string) =>
    `d:${tenantId}:${type}:v1`
};

// Get JSON from KV
export async function getJSON<T = any>(
  env: CacheEnv,
  key: string
): Promise<T | null> {
  try {
    const hit = await env.ANALYTICS_KV.get(key);
    return hit ? JSON.parse(hit) : null;
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
}

// Set JSON in KV with TTL
export async function setJSON(
  env: CacheEnv,
  key: string,
  value: any,
  ttlSec: number = 300
): Promise<void> {
  try {
    await env.ANALYTICS_KV.put(
      key,
      JSON.stringify(value),
      { expirationTtl: ttlSec }
    );
  } catch (error) {
    console.error('Cache set error:', error);
  }
}

// Delete key from KV
export async function del(
  env: CacheEnv,
  key: string
): Promise<void> {
  try {
    await env.ANALYTICS_KV.delete(key);
  } catch (error) {
    console.error('Cache delete error:', error);
  }
}

// Batch delete keys by pattern (prefix)
export async function delByPrefix(
  env: CacheEnv,
  prefix: string
): Promise<void> {
  try {
    const list = await env.ANALYTICS_KV.list({ prefix });
    const deletePromises = list.keys.map(key => env.ANALYTICS_KV.delete(key.name));
    await Promise.all(deletePromises);
  } catch (error) {
    console.error('Cache batch delete error:', error);
  }
}

// Cache-aside pattern helper
export async function cacheAside<T = any>(
  env: CacheEnv,
  key: string,
  fetcher: () => Promise<T>,
  ttlSec: number = 300
): Promise<{ data: T; cached: boolean }> {
  // Try cache first
  const cached = await getJSON<T>(env, key);
  if (cached !== null) {
    return { data: cached, cached: true };
  }

  // Fetch from source
  const data = await fetcher();

  // Store in cache (async, don't wait)
  setJSON(env, key, data, ttlSec).catch(() => {
    // Silent fail for cache write
  });

  return { data, cached: false };
}

// Invalidate related caches when data changes
export async function invalidateAnalyticsCache(
  env: CacheEnv,
  tenantId: string,
  type?: 'summary' | 'funnel' | 'cohort' | 'paths' | 'all'
): Promise<void> {
  if (type === 'all' || !type) {
    // Invalidate all analytics caches for tenant
    await delByPrefix(env, `a:${tenantId}:`);
  } else {
    // Invalidate specific type
    const prefix = type === 'funnel' ? `a:funnel:` : `a:${tenantId}:${type}:`;
    await delByPrefix(env, prefix);
  }
}

// Cache warming for critical paths
export async function warmCache(
  env: CacheEnv,
  tenantId: string,
  warmer: () => Promise<Record<string, any>>
): Promise<void> {
  try {
    const data = await warmer();
    const warmPromises = Object.entries(data).map(([key, value]) =>
      setJSON(env, key, value, 600) // 10 min for warmed cache
    );
    await Promise.all(warmPromises);
  } catch (error) {
    console.error('Cache warming error:', error);
  }
}
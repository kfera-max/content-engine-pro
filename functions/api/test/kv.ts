import { CacheEnv } from '../../_cache';

// Test KV namespace binding
export const onRequestGet: PagesFunction<CacheEnv> = async ({ env }) => {
  try {
    // Check if KV is bound
    if (!env.ANALYTICS_KV) {
      return Response.json({
        success: false,
        error: 'KV namespace not bound',
        env_keys: Object.keys(env)
      });
    }

    // Test write
    const testKey = `test-${Date.now()}`;
    const testValue = {
      message: 'Hello from KV!',
      timestamp: new Date().toISOString(),
      random: Math.random()
    };

    await env.ANALYTICS_KV.put(
      testKey,
      JSON.stringify(testValue),
      { expirationTtl: 60 } // 1 minute TTL
    );

    // Test read
    const retrieved = await env.ANALYTICS_KV.get(testKey);
    const parsed = retrieved ? JSON.parse(retrieved) : null;

    // Test list (first 10 keys)
    const list = await env.ANALYTICS_KV.list({ limit: 10 });

    // Clean up test key
    await env.ANALYTICS_KV.delete(testKey);

    return Response.json({
      success: true,
      kv_bound: true,
      test_write_read: {
        key: testKey,
        written: testValue,
        retrieved: parsed,
        match: JSON.stringify(testValue) === retrieved
      },
      keys_in_namespace: list.keys.map(k => ({
        name: k.name,
        expiration: k.expiration
      }))
    });

  } catch (error: any) {
    return Response.json({
      success: false,
      error: error.message || String(error),
      stack: error.stack
    }, { status: 500 });
  }
};

// Test write operation
export const onRequestPost: PagesFunction<CacheEnv> = async ({ env, request }) => {
  try {
    const { key, value, ttl = 300 } = await request.json();

    if (!key || !value) {
      return Response.json({
        success: false,
        error: 'key and value are required'
      }, { status: 400 });
    }

    await env.ANALYTICS_KV.put(
      key,
      JSON.stringify(value),
      { expirationTtl: ttl }
    );

    return Response.json({
      success: true,
      message: `Key '${key}' written successfully`,
      ttl
    });

  } catch (error: any) {
    return Response.json({
      success: false,
      error: error.message || String(error)
    }, { status: 500 });
  }
};

// Test delete operation
export const onRequestDelete: PagesFunction<CacheEnv> = async ({ env, request }) => {
  try {
    const url = new URL(request.url);
    const key = url.searchParams.get('key');

    if (!key) {
      return Response.json({
        success: false,
        error: 'key parameter is required'
      }, { status: 400 });
    }

    await env.ANALYTICS_KV.delete(key);

    return Response.json({
      success: true,
      message: `Key '${key}' deleted successfully`
    });

  } catch (error: any) {
    return Response.json({
      success: false,
      error: error.message || String(error)
    }, { status: 500 });
  }
};
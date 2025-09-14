// Cloudflare Pages Function for Content API v1
// Path: /api/v1/content

import { createClient } from '@supabase/supabase-js';

interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  API_KEYS: KVNamespace;
}

interface ApiKey {
  id: string;
  userId: string;
  name: string;
  permissions: string[];
  rateLimit: number;
  createdAt: string;
  lastUsed: string;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  // Initialize Supabase client
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);

  // API Key validation
  const apiKey = request.headers.get('X-API-Key');
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'API key required' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Validate API key
  const keyData = await env.API_KEYS.get(apiKey, 'json') as ApiKey | null;
  if (!keyData) {
    return new Response(JSON.stringify({ error: 'Invalid API key' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Check rate limiting
  const rateLimitKey = `rate:${apiKey}:${new Date().getHours()}`;
  const currentCount = parseInt(await env.API_KEYS.get(rateLimitKey) || '0');

  if (currentCount >= keyData.rateLimit) {
    return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'X-RateLimit-Limit': keyData.rateLimit.toString(),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': new Date(new Date().setHours(new Date().getHours() + 1, 0, 0, 0)).toISOString()
      }
    });
  }

  // Update rate limit counter
  await env.API_KEYS.put(rateLimitKey, (currentCount + 1).toString(), {
    expirationTtl: 3600 // 1 hour
  });

  // Update last used timestamp
  keyData.lastUsed = new Date().toISOString();
  await env.API_KEYS.put(apiKey, JSON.stringify(keyData));

  // Handle different HTTP methods
  const method = request.method;

  try {
    switch (method) {
      case 'GET':
        return await handleGet(url, supabase, keyData);
      case 'POST':
        return await handlePost(request, supabase, keyData);
      case 'PUT':
        return await handlePut(request, supabase, keyData);
      case 'DELETE':
        return await handleDelete(url, supabase, keyData);
      default:
        return new Response(JSON.stringify({ error: 'Method not allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json' }
        });
    }
  } catch (error) {
    console.error('API Error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

async function handleGet(url: URL, supabase: any, keyData: ApiKey) {
  // Check permissions
  if (!keyData.permissions.includes('content:read')) {
    return new Response(JSON.stringify({ error: 'Permission denied' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const id = url.searchParams.get('id');
  const limit = parseInt(url.searchParams.get('limit') || '10');
  const offset = parseInt(url.searchParams.get('offset') || '0');
  const platform = url.searchParams.get('platform');
  const status = url.searchParams.get('status');

  if (id) {
    // Get single content item
    const { data, error } = await supabase
      .from('content')
      .select('*')
      .eq('id', id)
      .eq('user_id', keyData.userId)
      .single();

    if (error) {
      return new Response(JSON.stringify({ error: 'Content not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } else {
    // Get content list
    let query = supabase
      .from('content')
      .select('*')
      .eq('user_id', keyData.userId)
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (platform) {
      query = query.eq('platform', platform);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error, count } = await query;

    if (error) {
      throw error;
    }

    return new Response(JSON.stringify({
      data,
      pagination: {
        limit,
        offset,
        total: count
      }
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

async function handlePost(request: Request, supabase: any, keyData: ApiKey) {
  // Check permissions
  if (!keyData.permissions.includes('content:write')) {
    return new Response(JSON.stringify({ error: 'Permission denied' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const body = await request.json() as any;

  // Validate required fields
  if (!body.title || !body.content) {
    return new Response(JSON.stringify({ error: 'Title and content are required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Create content
  const { data, error } = await supabase
    .from('content')
    .insert({
      ...body,
      user_id: keyData.userId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return new Response(JSON.stringify({ data }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handlePut(request: Request, supabase: any, keyData: ApiKey) {
  // Check permissions
  if (!keyData.permissions.includes('content:write')) {
    return new Response(JSON.stringify({ error: 'Permission denied' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const url = new URL(request.url);
  const id = url.pathname.split('/').pop();

  if (!id) {
    return new Response(JSON.stringify({ error: 'Content ID required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const body = await request.json() as any;

  // Update content
  const { data, error } = await supabase
    .from('content')
    .update({
      ...body,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .eq('user_id', keyData.userId)
    .select()
    .single();

  if (error) {
    return new Response(JSON.stringify({ error: 'Content not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({ data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handleDelete(url: URL, supabase: any, keyData: ApiKey) {
  // Check permissions
  if (!keyData.permissions.includes('content:delete')) {
    return new Response(JSON.stringify({ error: 'Permission denied' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const id = url.pathname.split('/').pop();

  if (!id) {
    return new Response(JSON.stringify({ error: 'Content ID required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Delete content
  const { error } = await supabase
    .from('content')
    .delete()
    .eq('id', id)
    .eq('user_id', keyData.userId);

  if (error) {
    return new Response(JSON.stringify({ error: 'Content not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({ message: 'Content deleted successfully' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}
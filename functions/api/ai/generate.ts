import { supabaseAdmin, getTenantId, Env } from '../../_supabase';
import { getVertexAccessTokenAsync } from '../../_gcpToken';

interface GenerateRequest {
  prompt: string;
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  topK?: number;
  model?: string;
  stream?: boolean;
  metadata?: Record<string, any>;
}

interface AIConfig {
  ai_mode: 'gemini' | 'vertex' | 'auto';
  api_key_encrypted?: string;
  gcp_service_account?: any;
  gcp_project_id?: string;
  gcp_location?: string;
  rate_limit_rpm?: number;
  usage_current?: number;
  usage_limit_monthly?: number;
  failover_enabled?: boolean;
  failover_provider_id?: string;
}

interface Provider {
  provider_type: string;
  model_id: string;
  endpoint: string;
  max_tokens: number;
  temperature: number;
}

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const startTime = Date.now();
  let auditMetadata: Record<string, any> = {};

  try {
    // Parse request
    const body: GenerateRequest = await request.json();
    const { prompt, systemPrompt, maxTokens, temperature, model, stream = false } = body;

    if (!prompt) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'Prompt is required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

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

    const supabase = supabaseAdmin(env);

    // Get tenant AI configuration
    const { data: aiConfig, error: configError } = await supabase
      .from('tenant_ai_config')
      .select(`
        *,
        provider:ai_providers(*)
      `)
      .eq('tenant_id', tenantId)
      .single();

    if (configError || !aiConfig) {
      // Use default Gemini configuration if no config exists
      return handleGeminiRequest(env, body, tenantId);
    }

    // Check usage limits
    if (aiConfig.usage_limit_monthly > 0 &&
        aiConfig.usage_current >= aiConfig.usage_limit_monthly) {
      return new Response(JSON.stringify({
        error: 'USAGE_LIMIT_EXCEEDED',
        message: 'Monthly usage limit exceeded',
        usage: {
          current: aiConfig.usage_current,
          limit: aiConfig.usage_limit_monthly
        }
      }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check rate limiting
    const rateLimitKey = `rate:${tenantId}`;
    // Implement rate limiting logic here if needed

    auditMetadata = {
      ai_mode: aiConfig.ai_mode,
      provider_type: aiConfig.provider?.provider_type,
      model: model || aiConfig.provider?.model_id,
      prompt_length: prompt.length,
      temperature,
      max_tokens: maxTokens
    };

    // Route to appropriate AI provider
    let response;
    let tokensUsed = 0;

    switch (aiConfig.ai_mode) {
      case 'vertex':
        response = await handleVertexRequest(
          aiConfig,
          body,
          tenantId,
          env
        );
        break;

      case 'gemini':
        response = await handleGeminiWithConfig(
          aiConfig,
          body,
          tenantId,
          env
        );
        break;

      case 'auto':
        // Intelligent routing based on request characteristics
        if (prompt.length > 4000 || maxTokens > 8192) {
          // Use Vertex for larger requests
          response = await handleVertexRequest(
            aiConfig,
            body,
            tenantId,
            env
          );
        } else {
          // Use Gemini for smaller requests
          response = await handleGeminiWithConfig(
            aiConfig,
            body,
            tenantId,
            env
          );
        }
        break;

      default:
        return handleGeminiRequest(env, body, tenantId);
    }

    // Parse response to get token usage
    const responseData = await response.clone().json();
    if (responseData.usage?.total_tokens) {
      tokensUsed = responseData.usage.total_tokens;
    } else if (responseData.candidates?.[0]?.tokenCount) {
      tokensUsed = responseData.candidates[0].tokenCount;
    }

    // Update usage counter
    if (tokensUsed > 0) {
      await supabase
        .from('tenant_ai_config')
        .update({
          usage_current: (aiConfig.usage_current || 0) + tokensUsed,
          updated_at: new Date().toISOString()
        })
        .eq('tenant_id', tenantId)
        .eq('provider_id', aiConfig.provider_id);

      // Track usage for billing
      await supabase
        .from('module_usage')
        .insert({
          tenant_id: tenantId,
          module_id: '00000000-0000-0000-0000-000000000001', // AI module ID
          usage_type: 'ai_generation',
          usage_count: tokensUsed,
          usage_units: 'tokens',
          period_start: new Date().toISOString(),
          period_end: new Date().toISOString(),
          metadata: {
            provider: aiConfig.ai_mode,
            model: model || aiConfig.provider?.model_id,
            prompt_length: prompt.length
          }
        });
    }

    // Audit log
    const duration = Date.now() - startTime;
    await supabase
      .from('audit_logs')
      .insert({
        tenant_id: tenantId,
        action_type: 'ai.generate',
        action_category: 'api',
        resource_type: 'ai_generation',
        resource_id: aiConfig.provider_id,
        status: 'success',
        duration_ms: duration,
        metadata: {
          ...auditMetadata,
          tokens_used: tokensUsed,
          response_status: response.status
        }
      })
      .catch(err => console.error('Audit log error:', err));

    return response;

  } catch (error) {
    console.error('AI generation error:', error);

    // Log error to audit
    const duration = Date.now() - startTime;
    const supabase = supabaseAdmin(env);
    const tenantId = await getTenantId(request, env);

    if (tenantId) {
      await supabase
        .from('audit_logs')
        .insert({
          tenant_id: tenantId,
          action_type: 'ai.generate',
          action_category: 'api',
          status: 'failure',
          error_message: error.message,
          duration_ms: duration,
          metadata: auditMetadata
        })
        .catch(err => console.error('Audit log error:', err));
    }

    return new Response(JSON.stringify({
      error: 'AI_GENERATION_FAILED',
      message: error.message || 'Failed to generate AI response'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

/**
 * Handle Vertex AI requests
 */
async function handleVertexRequest(
  aiConfig: AIConfig,
  request: GenerateRequest,
  tenantId: string,
  env: Env
): Promise<Response> {
  try {
    if (!aiConfig.gcp_service_account || !aiConfig.gcp_project_id) {
      throw new Error('Vertex AI not configured for this tenant');
    }

    // Get access token
    const accessToken = await getVertexAccessTokenAsync(
      aiConfig.gcp_service_account
    );

    const location = aiConfig.gcp_location || 'us-central1';
    const modelId = request.model || 'gemini-1.5-flash-001';

    // Construct Vertex AI endpoint
    const endpoint = `https://${location}-aiplatform.googleapis.com/v1/projects/${aiConfig.gcp_project_id}/locations/${location}/publishers/google/models/${modelId}:generateContent`;

    // Prepare request body for Vertex AI
    const vertexBody = {
      contents: [
        {
          role: 'user',
          parts: [{ text: request.prompt }]
        }
      ],
      generationConfig: {
        temperature: request.temperature || 0.7,
        topP: request.topP || 0.95,
        topK: request.topK || 40,
        maxOutputTokens: request.maxTokens || 8192,
      },
      safetySettings: [
        {
          category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
          threshold: 'BLOCK_ONLY_HIGH'
        }
      ]
    };

    // Add system prompt if provided
    if (request.systemPrompt) {
      vertexBody.contents.unshift({
        role: 'system',
        parts: [{ text: request.systemPrompt }]
      });
    }

    // Make request to Vertex AI
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(vertexBody)
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Vertex AI error: ${error}`);
    }

    const data = await response.json();

    // Transform response to common format
    return new Response(JSON.stringify({
      text: data.candidates?.[0]?.content?.parts?.[0]?.text || '',
      provider: 'vertex',
      model: modelId,
      usage: {
        prompt_tokens: data.usageMetadata?.promptTokenCount,
        completion_tokens: data.usageMetadata?.candidatesTokenCount,
        total_tokens: data.usageMetadata?.totalTokenCount
      },
      metadata: {
        safety_ratings: data.candidates?.[0]?.safetyRatings,
        finish_reason: data.candidates?.[0]?.finishReason
      }
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Vertex AI request failed:', error);

    // Failover to Gemini if enabled
    if (aiConfig.failover_enabled) {
      console.log('Failing over to Gemini...');
      return handleGeminiWithConfig(aiConfig, request, tenantId, env);
    }

    throw error;
  }
}

/**
 * Handle Gemini AI Studio requests with configuration
 */
async function handleGeminiWithConfig(
  aiConfig: AIConfig,
  request: GenerateRequest,
  tenantId: string,
  env: Env
): Promise<Response> {
  try {
    const apiKey = aiConfig.api_key_encrypted || env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('Gemini API key not configured');
    }

    const modelId = request.model || 'gemini-1.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent`;

    // Prepare request body for Gemini
    const geminiBody = {
      contents: [
        {
          parts: [{ text: request.prompt }]
        }
      ],
      generationConfig: {
        temperature: request.temperature || 0.7,
        topP: request.topP || 0.95,
        topK: request.topK || 40,
        maxOutputTokens: request.maxTokens || 8192,
      },
      safetySettings: [
        {
          category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
          threshold: 'BLOCK_ONLY_HIGH'
        }
      ]
    };

    // Add system instruction if provided
    if (request.systemPrompt) {
      geminiBody['systemInstruction'] = {
        parts: [{ text: request.systemPrompt }]
      };
    }

    // Make request to Gemini
    const response = await fetch(`${endpoint}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(geminiBody)
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Gemini API error: ${error}`);
    }

    const data = await response.json();

    // Transform response to common format
    return new Response(JSON.stringify({
      text: data.candidates?.[0]?.content?.parts?.[0]?.text || '',
      provider: 'gemini',
      model: modelId,
      usage: {
        prompt_tokens: data.usageMetadata?.promptTokenCount,
        completion_tokens: data.usageMetadata?.candidatesTokenCount,
        total_tokens: data.usageMetadata?.totalTokenCount
      },
      metadata: {
        safety_ratings: data.candidates?.[0]?.safetyRatings,
        finish_reason: data.candidates?.[0]?.finishReason
      }
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Gemini request failed:', error);
    throw error;
  }
}

/**
 * Handle basic Gemini requests (fallback)
 */
async function handleGeminiRequest(
  env: Env,
  request: GenerateRequest,
  tenantId: string
): Promise<Response> {
  const apiKey = env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({
      error: 'API_KEY_MISSING',
      message: 'Gemini API key not configured'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return handleGeminiWithConfig(
    {
      ai_mode: 'gemini',
      api_key_encrypted: apiKey
    },
    request,
    tenantId,
    env
  );
}
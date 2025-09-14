import { supabaseAdmin } from '../../../_supabase';
import { requireUser } from '../../../_auth';
import { canModuleAction } from '../../../_rbac';
import { Env } from '../../../_supabase';

// Stable hash function for consistent A/B distribution
function stableHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return (h >>> 0) % 10000;
}

// POST /api/mailing/enqueue/ab - Queue emails with segment and A/B testing
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const {
      tenant_id,
      campaign_id,
      segment_id,
      experiment_id,
      test_mode = false
    } = await request.json();

    if (!tenant_id || !campaign_id || !segment_id) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'tenant_id, campaign_id, and segment_id are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if user has mailing manager permission
    const hasPermission = await canModuleAction(env, user.id, tenant_id, 'mailing', ['manager']);

    if (!hasPermission) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'You need mailing manager permission to queue campaigns'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    // Get segment members
    const { data: members, error: segmentError } = await sb
      .from('mailing_segment_members')
      .select('email')
      .eq('segment_id', segment_id);

    if (segmentError) {
      console.error('Failed to fetch segment members:', segmentError);
      return new Response(JSON.stringify({
        error: 'SEGMENT_ERROR',
        message: segmentError.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!members || members.length === 0) {
      return new Response(JSON.stringify({
        error: 'EMPTY_SEGMENT',
        message: 'No recipients in the selected segment'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const emails = members.map(m => m.email);

    // Get experiment configuration if provided
    let variants: { key: string; weight: number; subject?: string; body_html?: string }[] = [];
    let traffic = 100;

    if (experiment_id) {
      // Get experiment details
      const { data: experiment } = await sb
        .from('mailing_experiments')
        .select('traffic')
        .eq('id', experiment_id)
        .single();

      if (experiment) {
        traffic = experiment.traffic;

        // Get variants
        const { data: experimentVariants } = await sb
          .from('mailing_experiment_variants')
          .select('key, weight, subject, body_html')
          .eq('experiment_id', experiment_id)
          .order('id');

        variants = experimentVariants || [];
      }
    }

    // Prepare messages to queue
    const messages: any[] = [];
    const exposures: any[] = [];

    for (const email of emails) {
      // Determine if recipient is in experiment
      const emailHash = stableHash(email);
      const inExperiment = experiment_id && (emailHash % 100 < traffic);

      let variantKey: string | null = null;

      if (inExperiment && variants.length > 0) {
        // Assign variant based on weighted distribution
        const roll = emailHash % 100;
        let accumulator = 0;

        for (const variant of variants) {
          accumulator += variant.weight;
          if (roll < accumulator) {
            variantKey = variant.key;
            break;
          }
        }

        // Default to first variant if no match
        if (!variantKey) {
          variantKey = variants[0].key;
        }
      }

      // Add to queue (unless in test mode)
      if (!test_mode) {
        messages.push({
          tenant_id,
          campaign_id,
          to_email: email,
          status: 'queued',
          provider_id: null,
          error: null,
          created_at: new Date().toISOString()
        });
      }

      // Track exposure for A/B test
      if (experiment_id && variantKey) {
        exposures.push({
          experiment_id,
          variant_key: variantKey,
          email,
          sent_at: new Date().toISOString()
        });
      }
    }

    // Insert messages into queue
    if (messages.length > 0) {
      const { error: queueError } = await sb
        .from('mailing_messages')
        .insert(messages);

      if (queueError) {
        console.error('Failed to queue messages:', queueError);
        return new Response(JSON.stringify({
          error: 'QUEUE_ERROR',
          message: queueError.message
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Insert exposure tracking
    if (exposures.length > 0) {
      const { error: exposureError } = await sb
        .from('mailing_exposures')
        .upsert(exposures, {
          onConflict: 'experiment_id,email'
        });

      if (exposureError) {
        console.error('Failed to track exposures:', exposureError);
        // Don't fail the whole operation for exposure tracking
      }
    }

    // Update campaign status
    if (!test_mode) {
      await sb
        .from('mailing_campaigns')
        .update({
          status: 'scheduled',
          scheduled_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', campaign_id);
    }

    // Update experiment status
    if (experiment_id && !test_mode) {
      await sb
        .from('mailing_experiments')
        .update({
          status: 'running'
        })
        .eq('id', experiment_id);
    }

    // Log the action
    await sb
      .from('audit_logs')
      .insert({
        tenant_id,
        performed_by_user_id: user.id,
        action_type: experiment_id ? 'mailing.campaign_queued_ab' : 'mailing.campaign_queued',
        action_category: 'module',
        resource_type: 'mailing_campaign',
        resource_id: campaign_id,
        status: 'success',
        metadata: {
          segment_id,
          experiment_id,
          recipient_count: messages.length,
          test_mode,
          variants: variants.map(v => ({ key: v.key, weight: v.weight }))
        }
      });

    // Return summary
    const variantDistribution = exposures.reduce((acc, exp) => {
      acc[exp.variant_key] = (acc[exp.variant_key] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Response.json({
      success: true,
      queued: messages.length,
      recipients: emails.length,
      experiment: experiment_id ? {
        id: experiment_id,
        traffic: `${traffic}%`,
        distribution: variantDistribution
      } : null,
      test_mode
    });

  } catch (error) {
    console.error('Enqueue error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to queue campaign'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
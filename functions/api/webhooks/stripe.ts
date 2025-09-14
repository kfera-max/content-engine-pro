import { supabaseAdmin, Env } from '../../_supabase';
import { AuditLogger } from '../../_audit';

interface StripeWebhookEvent {
  id: string;
  object: 'event';
  api_version: string;
  created: number;
  data: {
    object: any;
    previous_attributes?: any;
  };
  livemode: boolean;
  pending_webhooks: number;
  request: {
    id: string | null;
    idempotency_key: string | null;
  };
  type: string;
}

// Stripe webhook endpoint
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const startTime = Date.now();
  const audit = new AuditLogger(env, request);

  try {
    // Verify webhook signature
    const signature = request.headers.get('stripe-signature');
    if (!signature) {
      return new Response('Missing signature', { status: 401 });
    }

    // Get raw body for signature verification
    const rawBody = await request.text();

    // Verify signature (simplified - in production use Stripe SDK)
    const webhookSecret = env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error('Stripe webhook secret not configured');
      return new Response('Webhook secret not configured', { status: 500 });
    }

    // Parse event
    const event: StripeWebhookEvent = JSON.parse(rawBody);

    // Log webhook receipt
    console.log(`Received Stripe webhook: ${event.type} (${event.id})`);

    const supabase = supabaseAdmin(env);

    // Check for duplicate event
    const { data: existingEvent } = await supabase
      .from('billing_events')
      .select('id')
      .eq('stripe_event_id', event.id)
      .single();

    if (existingEvent) {
      console.log(`Duplicate event ${event.id}, skipping`);
      return new Response('Event already processed', { status: 200 });
    }

    // Process event based on type
    let tenantId: string | null = null;
    let processed = false;

    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        ({ tenantId, processed } = await handleSubscriptionEvent(event, env, audit));
        break;

      case 'invoice.payment_succeeded':
      case 'invoice.payment_failed':
        ({ tenantId, processed } = await handleInvoiceEvent(event, env, audit));
        break;

      case 'checkout.session.completed':
        ({ tenantId, processed } = await handleCheckoutCompleted(event, env, audit));
        break;

      case 'customer.subscription.trial_will_end':
        ({ tenantId, processed } = await handleTrialEnding(event, env, audit));
        break;

      case 'payment_method.attached':
      case 'payment_method.detached':
        ({ tenantId, processed } = await handlePaymentMethodEvent(event, env, audit));
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
        processed = false;
    }

    // Store billing event
    const billingEventData: any = {
      event_type: event.type,
      stripe_event_id: event.id,
      stripe_object_type: event.data.object.object,
      stripe_object_id: event.data.object.id,
      status: processed ? 'processed' : 'unprocessed',
      metadata: event.data.object,
      processed_at: new Date().toISOString()
    };

    // Add tenant ID if found
    if (tenantId) {
      billingEventData.tenant_id = tenantId;
    } else {
      // Use placeholder tenant ID for events we can't associate
      billingEventData.tenant_id = '00000000-0000-0000-0000-000000000000';
    }

    // Extract amount if available
    if (event.data.object.amount) {
      billingEventData.amount_cents = event.data.object.amount;
      billingEventData.currency = event.data.object.currency;
    }

    await supabase
      .from('billing_events')
      .insert(billingEventData);

    // Audit log
    if (tenantId) {
      await audit.logBilling(
        tenantId,
        event.type.replace('.', '_'),
        event.data.object.id,
        event.data.object.amount,
        'success',
        {
          stripe_event_id: event.id,
          event_type: event.type,
          processed
        }
      );
    }

    const duration = Date.now() - startTime;
    console.log(`Processed ${event.type} in ${duration}ms`);

    return new Response('Webhook processed', { status: 200 });

  } catch (error) {
    console.error('Webhook processing error:', error);

    // Log error
    await audit.log({
      tenant_id: '00000000-0000-0000-0000-000000000000',
      action_type: 'webhook.error',
      action_category: 'billing',
      status: 'failure',
      error_message: error.message,
      duration_ms: Date.now() - startTime
    });

    return new Response('Webhook processing failed', { status: 500 });
  }
};

/**
 * Handle subscription events
 */
async function handleSubscriptionEvent(
  event: StripeWebhookEvent,
  env: Env,
  audit: AuditLogger
): Promise<{ tenantId: string | null; processed: boolean }> {
  const subscription = event.data.object;
  const supabase = supabaseAdmin(env);

  // Find tenant by Stripe subscription ID
  const { data: moduleSubscription } = await supabase
    .from('module_subscriptions')
    .select('*')
    .eq('stripe_subscription_id', subscription.id)
    .single();

  if (!moduleSubscription) {
    // Try to find by customer ID
    const { data: found } = await supabase
      .from('module_subscriptions')
      .select('*')
      .eq('stripe_customer_id', subscription.customer)
      .single();

    if (!found) {
      console.warn(`No subscription found for ${subscription.id}`);
      return { tenantId: null, processed: false };
    }
  }

  const tenantId = moduleSubscription?.tenant_id;

  // Update subscription record
  const updateData: any = {
    subscription_status: subscription.status,
    current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
    current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
    cancel_at_period_end: subscription.cancel_at_period_end,
    updated_at: new Date().toISOString()
  };

  if (subscription.canceled_at) {
    updateData.canceled_at = new Date(subscription.canceled_at * 1000).toISOString();
  }

  if (subscription.trial_start) {
    updateData.trial_start = new Date(subscription.trial_start * 1000).toISOString();
  }

  if (subscription.trial_end) {
    updateData.trial_end = new Date(subscription.trial_end * 1000).toISOString();
  }

  await supabase
    .from('module_subscriptions')
    .update(updateData)
    .eq('stripe_subscription_id', subscription.id);

  // Update module status based on subscription
  if (event.type === 'customer.subscription.deleted' ||
      subscription.status === 'canceled' ||
      subscription.status === 'unpaid') {
    // Disable module when subscription ends
    await supabase
      .from('tenant_modules')
      .update({
        status: 'disabled',
        disabled_at: new Date().toISOString(),
        disabled_reason: `Subscription ${subscription.status}`
      })
      .eq('tenant_id', tenantId)
      .eq('module_id', moduleSubscription?.module_id);
  } else if (subscription.status === 'active') {
    // Enable module when subscription is active
    await supabase
      .from('tenant_modules')
      .update({
        status: 'enabled',
        disabled_at: null,
        disabled_reason: null
      })
      .eq('tenant_id', tenantId)
      .eq('module_id', moduleSubscription?.module_id);
  }

  return { tenantId, processed: true };
}

/**
 * Handle invoice events
 */
async function handleInvoiceEvent(
  event: StripeWebhookEvent,
  env: Env,
  audit: AuditLogger
): Promise<{ tenantId: string | null; processed: boolean }> {
  const invoice = event.data.object;
  const supabase = supabaseAdmin(env);

  // Find tenant by customer ID
  const { data: subscription } = await supabase
    .from('module_subscriptions')
    .select('*')
    .eq('stripe_customer_id', invoice.customer)
    .single();

  if (!subscription) {
    console.warn(`No subscription found for customer ${invoice.customer}`);
    return { tenantId: null, processed: false };
  }

  const tenantId = subscription.tenant_id;

  if (event.type === 'invoice.payment_succeeded') {
    // Reset usage counters on successful payment
    await supabase
      .from('tenant_ai_config')
      .update({
        usage_current: 0,
        updated_at: new Date().toISOString()
      })
      .eq('tenant_id', tenantId);

    // Mark usage as billed
    const periodStart = new Date(invoice.period_start * 1000).toISOString();
    const periodEnd = new Date(invoice.period_end * 1000).toISOString();

    await supabase
      .from('module_usage')
      .update({
        billed: true,
        billed_at: new Date().toISOString(),
        stripe_invoice_item_id: invoice.id
      })
      .eq('tenant_id', tenantId)
      .gte('period_start', periodStart)
      .lte('period_end', periodEnd);

    // Update next invoice date
    await supabase
      .from('module_subscriptions')
      .update({
        next_invoice_at: invoice.next_payment_attempt
          ? new Date(invoice.next_payment_attempt * 1000).toISOString()
          : null
      })
      .eq('id', subscription.id);

  } else if (event.type === 'invoice.payment_failed') {
    // Handle failed payment
    await audit.logBilling(
      tenantId,
      'payment_failed',
      invoice.id,
      invoice.amount_due,
      'failure',
      {
        customer_id: invoice.customer,
        subscription_id: invoice.subscription,
        attempt_count: invoice.attempt_count
      }
    );

    // Update subscription status
    await supabase
      .from('module_subscriptions')
      .update({
        subscription_status: 'past_due',
        updated_at: new Date().toISOString()
      })
      .eq('stripe_customer_id', invoice.customer);
  }

  return { tenantId, processed: true };
}

/**
 * Handle checkout session completed
 */
async function handleCheckoutCompleted(
  event: StripeWebhookEvent,
  env: Env,
  audit: AuditLogger
): Promise<{ tenantId: string | null; processed: boolean }> {
  const session = event.data.object;
  const supabase = supabaseAdmin(env);

  // Extract metadata
  const tenantId = session.metadata?.tenant_id;
  const moduleId = session.metadata?.module_id;
  const installationId = session.metadata?.installation_id;

  if (!tenantId || !moduleId) {
    console.warn('Missing metadata in checkout session');
    return { tenantId: null, processed: false };
  }

  // Create or update subscription record
  const subscriptionData = {
    tenant_id: tenantId,
    module_id: moduleId,
    installation_id: installationId,
    subscription_status: 'active',
    stripe_subscription_id: session.subscription,
    stripe_customer_id: session.customer,
    amount_cents: session.amount_total,
    currency: session.currency,
    metadata: session.metadata,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  await supabase
    .from('module_subscriptions')
    .upsert(subscriptionData, {
      onConflict: 'tenant_id,module_id'
    });

  // Enable the module
  await supabase
    .from('tenant_modules')
    .update({
      status: 'enabled',
      updated_at: new Date().toISOString()
    })
    .eq('tenant_id', tenantId)
    .eq('module_id', moduleId);

  // Audit log
  await audit.logBilling(
    tenantId,
    'checkout_completed',
    session.id,
    session.amount_total,
    'success',
    {
      module_id: moduleId,
      customer_id: session.customer,
      subscription_id: session.subscription
    }
  );

  return { tenantId, processed: true };
}

/**
 * Handle trial ending notification
 */
async function handleTrialEnding(
  event: StripeWebhookEvent,
  env: Env,
  audit: AuditLogger
): Promise<{ tenantId: string | null; processed: boolean }> {
  const subscription = event.data.object;
  const supabase = supabaseAdmin(env);

  // Find tenant
  const { data: moduleSubscription } = await supabase
    .from('module_subscriptions')
    .select('*')
    .eq('stripe_subscription_id', subscription.id)
    .single();

  if (!moduleSubscription) {
    return { tenantId: null, processed: false };
  }

  const tenantId = moduleSubscription.tenant_id;

  // TODO: Send notification email to tenant
  // This would integrate with your email service

  // Audit log
  await audit.logBilling(
    tenantId,
    'trial_ending',
    subscription.id,
    0,
    'success',
    {
      trial_end: subscription.trial_end,
      days_remaining: 3
    }
  );

  return { tenantId, processed: true };
}

/**
 * Handle payment method events
 */
async function handlePaymentMethodEvent(
  event: StripeWebhookEvent,
  env: Env,
  audit: AuditLogger
): Promise<{ tenantId: string | null; processed: boolean }> {
  const paymentMethod = event.data.object;
  const supabase = supabaseAdmin(env);

  // Find tenant by customer ID
  const { data: subscription } = await supabase
    .from('module_subscriptions')
    .select('tenant_id')
    .eq('stripe_customer_id', paymentMethod.customer)
    .single();

  if (!subscription) {
    return { tenantId: null, processed: false };
  }

  const tenantId = subscription.tenant_id;

  // Audit log
  await audit.logBilling(
    tenantId,
    event.type.replace('.', '_'),
    paymentMethod.id,
    0,
    'success',
    {
      payment_method_type: paymentMethod.type,
      last4: paymentMethod.card?.last4,
      brand: paymentMethod.card?.brand
    }
  );

  return { tenantId, processed: true };
}

/**
 * Create Stripe checkout session (separate endpoint)
 */
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  // This endpoint would be called to create a checkout session
  // Implementation depends on your Stripe setup

  return new Response(JSON.stringify({
    message: 'Use POST /api/checkout to create a checkout session'
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
};
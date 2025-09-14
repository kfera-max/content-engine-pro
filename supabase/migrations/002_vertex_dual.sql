-- Dual AI Mode with Marketplace and Billing System
-- Complete enterprise-grade module management infrastructure

-- 1. AI Provider Configuration
CREATE TABLE IF NOT EXISTS ai_providers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  provider_type VARCHAR(50) NOT NULL CHECK (provider_type IN ('gemini', 'vertex', 'openai', 'claude')),
  name VARCHAR(100) NOT NULL,
  endpoint TEXT,
  model_id VARCHAR(100),
  max_tokens INTEGER DEFAULT 8192,
  temperature DECIMAL(3,2) DEFAULT 0.7,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tenant AI Configuration
CREATE TABLE IF NOT EXISTS tenant_ai_config (
  tenant_id UUID NOT NULL,
  provider_id UUID NOT NULL REFERENCES ai_providers(id),
  ai_mode VARCHAR(20) DEFAULT 'gemini' CHECK (ai_mode IN ('gemini', 'vertex', 'auto')),
  api_key_encrypted TEXT, -- For Gemini AI Studio
  gcp_service_account JSONB, -- For Vertex AI
  gcp_project_id VARCHAR(100),
  gcp_location VARCHAR(50) DEFAULT 'us-central1',
  usage_limit_monthly INTEGER DEFAULT 100000,
  usage_current INTEGER DEFAULT 0,
  rate_limit_rpm INTEGER DEFAULT 60,
  failover_enabled BOOLEAN DEFAULT true,
  failover_provider_id UUID REFERENCES ai_providers(id),
  config JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (tenant_id, provider_id)
);

-- 3. Module Marketplace
CREATE TABLE IF NOT EXISTS marketplace_modules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  module_key VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  short_description TEXT,
  long_description TEXT,
  category VARCHAR(50) NOT NULL,
  icon_url TEXT,
  preview_images TEXT[] DEFAULT '{}',
  author VARCHAR(100),
  author_url TEXT,
  version VARCHAR(20) NOT NULL,
  semver_major INTEGER NOT NULL,
  semver_minor INTEGER NOT NULL,
  semver_patch INTEGER NOT NULL,
  min_platform_version VARCHAR(20),
  max_platform_version VARCHAR(20),
  dependencies JSONB DEFAULT '[]',
  pricing_model VARCHAR(20) CHECK (pricing_model IN ('free', 'one_time', 'subscription', 'usage_based')),
  price_cents INTEGER DEFAULT 0,
  price_period VARCHAR(20) CHECK (price_period IN ('monthly', 'yearly', 'once', 'per_use')),
  trial_days INTEGER DEFAULT 0,
  installation_count INTEGER DEFAULT 0,
  average_rating DECIMAL(2,1),
  review_count INTEGER DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  is_featured BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT false,
  published_at TIMESTAMPTZ,
  deprecated BOOLEAN DEFAULT false,
  deprecation_notice TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Module Versions
CREATE TABLE IF NOT EXISTS module_versions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  module_id UUID NOT NULL REFERENCES marketplace_modules(id) ON DELETE CASCADE,
  version VARCHAR(20) NOT NULL,
  semver_major INTEGER NOT NULL,
  semver_minor INTEGER NOT NULL,
  semver_patch INTEGER NOT NULL,
  release_notes TEXT,
  breaking_changes TEXT[] DEFAULT '{}',
  migration_script TEXT,
  download_url TEXT,
  checksum VARCHAR(64),
  min_platform_version VARCHAR(20),
  is_stable BOOLEAN DEFAULT true,
  is_beta BOOLEAN DEFAULT false,
  is_deprecated BOOLEAN DEFAULT false,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(module_id, version)
);

-- 5. Module Installations
CREATE TABLE IF NOT EXISTS module_installations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  module_id UUID NOT NULL REFERENCES marketplace_modules(id),
  version_id UUID NOT NULL REFERENCES module_versions(id),
  installed_version VARCHAR(20) NOT NULL,
  latest_version VARCHAR(20),
  auto_update BOOLEAN DEFAULT false,
  installation_type VARCHAR(20) DEFAULT 'manual' CHECK (installation_type IN ('manual', 'auto', 'forced')),
  installation_source VARCHAR(50),
  installed_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_update_check TIMESTAMPTZ DEFAULT NOW(),
  license_key TEXT,
  license_valid_until TIMESTAMPTZ,
  config JSONB DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  UNIQUE(tenant_id, module_id)
);

-- 6. Module Subscriptions (for billing)
CREATE TABLE IF NOT EXISTS module_subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  module_id UUID NOT NULL REFERENCES marketplace_modules(id),
  installation_id UUID REFERENCES module_installations(id),
  subscription_status VARCHAR(20) NOT NULL CHECK (subscription_status IN ('active', 'trialing', 'past_due', 'canceled', 'incomplete')),
  stripe_subscription_id VARCHAR(100) UNIQUE,
  stripe_customer_id VARCHAR(100),
  stripe_price_id VARCHAR(100),
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT false,
  canceled_at TIMESTAMPTZ,
  trial_start TIMESTAMPTZ,
  trial_end TIMESTAMPTZ,
  amount_cents INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  billing_interval VARCHAR(20) CHECK (billing_interval IN ('monthly', 'yearly')),
  next_invoice_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Usage Tracking
CREATE TABLE IF NOT EXISTS module_usage (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  module_id UUID NOT NULL REFERENCES marketplace_modules(id),
  usage_type VARCHAR(50) NOT NULL,
  usage_count INTEGER DEFAULT 0,
  usage_units VARCHAR(20) DEFAULT 'calls',
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  billed BOOLEAN DEFAULT false,
  billed_at TIMESTAMPTZ,
  stripe_invoice_item_id VARCHAR(100),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Comprehensive Audit Log
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  user_id UUID,
  actor_type VARCHAR(20) DEFAULT 'user' CHECK (actor_type IN ('user', 'system', 'api', 'admin')),
  actor_id VARCHAR(100),
  actor_email VARCHAR(255),
  action_type VARCHAR(50) NOT NULL,
  action_category VARCHAR(30) CHECK (action_category IN ('auth', 'module', 'billing', 'settings', 'data', 'api', 'security')),
  resource_type VARCHAR(50),
  resource_id VARCHAR(100),
  resource_name VARCHAR(255),
  old_value JSONB,
  new_value JSONB,
  ip_address INET,
  user_agent TEXT,
  request_id VARCHAR(100),
  session_id VARCHAR(100),
  status VARCHAR(20) DEFAULT 'success' CHECK (status IN ('success', 'failure', 'partial', 'pending')),
  error_message TEXT,
  duration_ms INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  INDEX idx_audit_tenant_created (tenant_id, created_at DESC),
  INDEX idx_audit_user_created (user_id, created_at DESC),
  INDEX idx_audit_action_created (action_type, created_at DESC),
  INDEX idx_audit_resource (resource_type, resource_id)
);

-- 9. Billing Events
CREATE TABLE IF NOT EXISTS billing_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  event_type VARCHAR(50) NOT NULL,
  stripe_event_id VARCHAR(100) UNIQUE,
  stripe_object_type VARCHAR(50),
  stripe_object_id VARCHAR(100),
  amount_cents INTEGER,
  currency VARCHAR(3),
  status VARCHAR(20),
  description TEXT,
  metadata JSONB DEFAULT '{}',
  processed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Module Reviews
CREATE TABLE IF NOT EXISTS module_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  module_id UUID NOT NULL REFERENCES marketplace_modules(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  user_id UUID,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200),
  review TEXT,
  is_verified_purchase BOOLEAN DEFAULT false,
  helpful_count INTEGER DEFAULT 0,
  reported BOOLEAN DEFAULT false,
  admin_response TEXT,
  admin_responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(module_id, tenant_id)
);

-- 11. Create indexes for performance
CREATE INDEX idx_ai_config_tenant ON tenant_ai_config(tenant_id);
CREATE INDEX idx_ai_config_mode ON tenant_ai_config(ai_mode);
CREATE INDEX idx_marketplace_category ON marketplace_modules(category);
CREATE INDEX idx_marketplace_featured ON marketplace_modules(is_featured) WHERE is_featured = true;
CREATE INDEX idx_marketplace_published ON marketplace_modules(is_published) WHERE is_published = true;
CREATE INDEX idx_installations_tenant ON module_installations(tenant_id);
CREATE INDEX idx_installations_module ON module_installations(module_id);
CREATE INDEX idx_subscriptions_tenant ON module_subscriptions(tenant_id);
CREATE INDEX idx_subscriptions_status ON module_subscriptions(subscription_status);
CREATE INDEX idx_subscriptions_stripe ON module_subscriptions(stripe_subscription_id);
CREATE INDEX idx_usage_tenant_period ON module_usage(tenant_id, period_start, period_end);
CREATE INDEX idx_billing_tenant ON billing_events(tenant_id);
CREATE INDEX idx_billing_stripe ON billing_events(stripe_event_id);

-- 12. Create views for easy querying

-- View for module installation status with subscription info
CREATE OR REPLACE VIEW module_installation_status AS
SELECT
  mi.tenant_id,
  mi.module_id,
  mm.module_key,
  mm.display_name,
  mm.category,
  mi.installed_version,
  mi.latest_version,
  mi.installed_version = mi.latest_version AS is_up_to_date,
  ms.subscription_status,
  ms.current_period_end,
  ms.cancel_at_period_end,
  mm.pricing_model,
  mm.price_cents,
  mm.price_period
FROM module_installations mi
JOIN marketplace_modules mm ON mi.module_id = mm.id
LEFT JOIN module_subscriptions ms ON mi.id = ms.installation_id;

-- View for AI usage statistics
CREATE OR REPLACE VIEW ai_usage_stats AS
SELECT
  tac.tenant_id,
  tac.ai_mode,
  ap.provider_type,
  ap.name AS provider_name,
  tac.usage_current,
  tac.usage_limit_monthly,
  CASE
    WHEN tac.usage_limit_monthly > 0
    THEN ROUND((tac.usage_current::DECIMAL / tac.usage_limit_monthly) * 100, 2)
    ELSE 0
  END AS usage_percentage,
  tac.rate_limit_rpm,
  tac.failover_enabled
FROM tenant_ai_config tac
JOIN ai_providers ap ON tac.provider_id = ap.id
WHERE ap.is_active = true;

-- 13. Insert default AI providers
INSERT INTO ai_providers (provider_type, name, endpoint, model_id, max_tokens) VALUES
  ('gemini', 'Gemini 1.5 Flash', 'https://generativelanguage.googleapis.com/v1beta', 'gemini-1.5-flash', 8192),
  ('gemini', 'Gemini 1.5 Pro', 'https://generativelanguage.googleapis.com/v1beta', 'gemini-1.5-pro', 32768),
  ('vertex', 'Vertex AI Gemini 1.5 Flash', 'https://us-central1-aiplatform.googleapis.com', 'gemini-1.5-flash-001', 8192),
  ('vertex', 'Vertex AI Gemini 1.5 Pro', 'https://us-central1-aiplatform.googleapis.com', 'gemini-1.5-pro-001', 32768)
ON CONFLICT DO NOTHING;

-- 14. RLS Policies

-- AI Config: Tenants can only see their own config
ALTER TABLE tenant_ai_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_ai_config_tenant_select" ON tenant_ai_config
  FOR SELECT USING (
    tenant_id = COALESCE(
      (auth.jwt() ->> 'tenant_id')::UUID,
      auth.uid()
    )
  );

-- Marketplace: Everyone can read published modules
ALTER TABLE marketplace_modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "marketplace_public_read" ON marketplace_modules
  FOR SELECT USING (is_published = true);

-- Installations: Tenants see only their installations
ALTER TABLE module_installations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "installations_tenant_select" ON module_installations
  FOR SELECT USING (
    tenant_id = COALESCE(
      (auth.jwt() ->> 'tenant_id')::UUID,
      auth.uid()
    )
  );

-- Subscriptions: Tenants see only their subscriptions
ALTER TABLE module_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subscriptions_tenant_select" ON module_subscriptions
  FOR SELECT USING (
    tenant_id = COALESCE(
      (auth.jwt() ->> 'tenant_id')::UUID,
      auth.uid()
    )
  );

-- Audit logs: Admins only
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_admin_only" ON audit_logs
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin' OR
    auth.jwt() ->> 'user_metadata' ->> 'role' = 'admin'
  );

-- 15. Functions for module lifecycle

-- Function to install a module
CREATE OR REPLACE FUNCTION install_module(
  p_tenant_id UUID,
  p_module_key VARCHAR(50),
  p_version VARCHAR(20) DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_module_id UUID;
  v_version_id UUID;
  v_installation_id UUID;
BEGIN
  -- Get module ID
  SELECT id INTO v_module_id
  FROM marketplace_modules
  WHERE module_key = p_module_key AND is_published = true;

  IF v_module_id IS NULL THEN
    RAISE EXCEPTION 'Module not found or not published: %', p_module_key;
  END IF;

  -- Get version ID (latest if not specified)
  IF p_version IS NULL THEN
    SELECT id INTO v_version_id
    FROM module_versions
    WHERE module_id = v_module_id
      AND is_stable = true
      AND NOT is_deprecated
    ORDER BY semver_major DESC, semver_minor DESC, semver_patch DESC
    LIMIT 1;
  ELSE
    SELECT id INTO v_version_id
    FROM module_versions
    WHERE module_id = v_module_id AND version = p_version;
  END IF;

  IF v_version_id IS NULL THEN
    RAISE EXCEPTION 'Version not found for module: %', p_module_key;
  END IF;

  -- Create installation record
  INSERT INTO module_installations (
    tenant_id, module_id, version_id, installed_version, latest_version
  )
  SELECT
    p_tenant_id,
    v_module_id,
    v_version_id,
    mv.version,
    mv.version
  FROM module_versions mv
  WHERE mv.id = v_version_id
  RETURNING id INTO v_installation_id;

  -- Log the installation
  INSERT INTO audit_logs (
    tenant_id, action_type, action_category,
    resource_type, resource_id, resource_name
  ) VALUES (
    p_tenant_id, 'module.install', 'module',
    'module', v_module_id::VARCHAR, p_module_key
  );

  -- Update installation count
  UPDATE marketplace_modules
  SET installation_count = installation_count + 1
  WHERE id = v_module_id;

  RETURN v_installation_id;
END;
$$ LANGUAGE plpgsql;

-- Function to handle Stripe webhook events
CREATE OR REPLACE FUNCTION handle_stripe_webhook(
  p_event_type VARCHAR(50),
  p_stripe_event_id VARCHAR(100),
  p_data JSONB
)
RETURNS VOID AS $$
DECLARE
  v_tenant_id UUID;
  v_subscription_id VARCHAR(100);
BEGIN
  -- Extract subscription ID from event data
  v_subscription_id := p_data->>'id';

  -- Get tenant ID from subscription
  SELECT tenant_id INTO v_tenant_id
  FROM module_subscriptions
  WHERE stripe_subscription_id = v_subscription_id;

  IF v_tenant_id IS NULL AND p_event_type LIKE 'customer.subscription%' THEN
    -- Try to get tenant from customer ID
    SELECT tenant_id INTO v_tenant_id
    FROM module_subscriptions
    WHERE stripe_customer_id = p_data->'customer'->>'id'
    LIMIT 1;
  END IF;

  -- Log billing event
  INSERT INTO billing_events (
    tenant_id, event_type, stripe_event_id,
    stripe_object_type, stripe_object_id,
    amount_cents, currency, status, metadata
  ) VALUES (
    COALESCE(v_tenant_id, '00000000-0000-0000-0000-000000000000'::UUID),
    p_event_type, p_stripe_event_id,
    p_data->>'object', v_subscription_id,
    (p_data->'amount_paid')::INTEGER,
    p_data->>'currency',
    p_data->>'status',
    p_data
  );

  -- Update subscription status based on event
  CASE p_event_type
    WHEN 'customer.subscription.updated' THEN
      UPDATE module_subscriptions
      SET
        subscription_status = p_data->>'status',
        current_period_start = to_timestamp((p_data->>'current_period_start')::INTEGER),
        current_period_end = to_timestamp((p_data->>'current_period_end')::INTEGER),
        cancel_at_period_end = (p_data->>'cancel_at_period_end')::BOOLEAN,
        updated_at = NOW()
      WHERE stripe_subscription_id = v_subscription_id;

    WHEN 'customer.subscription.deleted' THEN
      UPDATE module_subscriptions
      SET
        subscription_status = 'canceled',
        canceled_at = NOW(),
        updated_at = NOW()
      WHERE stripe_subscription_id = v_subscription_id;

    WHEN 'invoice.payment_succeeded' THEN
      -- Reset usage counters if needed
      UPDATE tenant_ai_config
      SET usage_current = 0
      WHERE tenant_id = v_tenant_id;

    ELSE
      -- Just log other events
      NULL;
  END CASE;

  -- Audit log
  INSERT INTO audit_logs (
    tenant_id, action_type, action_category,
    resource_type, resource_id, metadata
  ) VALUES (
    v_tenant_id, 'billing.' || p_event_type, 'billing',
    'subscription', v_subscription_id, p_data
  );
END;
$$ LANGUAGE plpgsql;

-- 16. Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ai_providers_updated_at BEFORE UPDATE ON ai_providers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tenant_ai_config_updated_at BEFORE UPDATE ON tenant_ai_config
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_marketplace_modules_updated_at BEFORE UPDATE ON marketplace_modules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_module_installations_updated_at BEFORE UPDATE ON module_installations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_module_subscriptions_updated_at BEFORE UPDATE ON module_subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 17. Grant permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON ai_providers TO anon, authenticated;
GRANT SELECT ON tenant_ai_config TO authenticated;
GRANT SELECT ON marketplace_modules TO anon, authenticated;
GRANT SELECT ON module_versions TO anon, authenticated;
GRANT ALL ON module_installations TO authenticated;
GRANT ALL ON module_subscriptions TO authenticated;
GRANT ALL ON module_usage TO authenticated;
GRANT SELECT ON module_installation_status TO authenticated;
GRANT SELECT ON ai_usage_stats TO authenticated;
GRANT ALL ON audit_logs TO authenticated;
GRANT ALL ON billing_events TO authenticated;
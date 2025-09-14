-- Admin Operations Tables: Job Runs, Webhook DLQ, Feature Flags, etc.

-- Job runs tracking table
CREATE TABLE IF NOT EXISTS job_runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  job_name VARCHAR(100) NOT NULL,
  job_type VARCHAR(50) NOT NULL CHECK (job_type IN ('cron', 'webhook', 'manual', 'system')),
  status VARCHAR(20) NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'success', 'failed', 'partial', 'timeout')),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_ms INTEGER,
  metadata JSONB DEFAULT '{}',
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  next_retry_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id),
  CONSTRAINT check_completion CHECK (
    (status IN ('running') AND completed_at IS NULL) OR
    (status NOT IN ('running') AND completed_at IS NOT NULL)
  )
);

-- Webhook Dead Letter Queue
CREATE TABLE IF NOT EXISTS webhook_dlq (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  webhook_url TEXT NOT NULL,
  method VARCHAR(10) DEFAULT 'POST',
  headers JSONB DEFAULT '{}',
  payload JSONB NOT NULL,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 5,
  next_retry_at TIMESTAMPTZ,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'retrying', 'failed', 'success', 'abandoned')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_attempted_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  tenant_id UUID REFERENCES tenants(id),
  related_entity_type VARCHAR(50),
  related_entity_id UUID
);

-- Feature flags for gradual rollout
CREATE TABLE IF NOT EXISTS feature_flags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  flag_key VARCHAR(100) UNIQUE NOT NULL,
  display_name VARCHAR(200) NOT NULL,
  description TEXT,
  enabled BOOLEAN DEFAULT false,
  rollout_percentage INTEGER DEFAULT 0 CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100),
  tenant_overrides JSONB DEFAULT '{}', -- {"tenant_id": true/false}
  user_overrides JSONB DEFAULT '{}', -- {"user_id": true/false}
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- System health metrics
CREATE TABLE IF NOT EXISTS system_metrics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_type VARCHAR(50) NOT NULL,
  metric_name VARCHAR(100) NOT NULL,
  metric_value NUMERIC NOT NULL,
  unit VARCHAR(20),
  tags JSONB DEFAULT '{}',
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  aggregation_period VARCHAR(20) DEFAULT 'minute' CHECK (aggregation_period IN ('minute', 'hour', 'day', 'week', 'month'))
);

-- Admin activity log (separate from audit_logs for admin-specific actions)
CREATE TABLE IF NOT EXISTS admin_activity (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_user_id UUID NOT NULL REFERENCES auth.users(id),
  action_type VARCHAR(100) NOT NULL,
  action_category VARCHAR(50) NOT NULL CHECK (action_category IN ('user_management', 'tenant_management', 'module_management', 'billing', 'security', 'system')),
  resource_type VARCHAR(50),
  resource_id UUID,
  metadata JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  status VARCHAR(20) DEFAULT 'success' CHECK (status IN ('success', 'failed', 'partial')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Maintenance windows
CREATE TABLE IF NOT EXISTS maintenance_windows (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  maintenance_type VARCHAR(50) CHECK (maintenance_type IN ('scheduled', 'emergency', 'update')),
  affected_services TEXT[],
  notification_sent BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT check_time_order CHECK (end_time > start_time)
);

-- Indexes for performance
CREATE INDEX idx_job_runs_status ON job_runs(status) WHERE status = 'running';
CREATE INDEX idx_job_runs_job_name ON job_runs(job_name, started_at DESC);
CREATE INDEX idx_webhook_dlq_status ON webhook_dlq(status) WHERE status IN ('pending', 'retrying');
CREATE INDEX idx_webhook_dlq_retry ON webhook_dlq(next_retry_at) WHERE status = 'pending';
CREATE INDEX idx_feature_flags_key ON feature_flags(flag_key) WHERE enabled = true;
CREATE INDEX idx_system_metrics_type ON system_metrics(metric_type, timestamp DESC);
CREATE INDEX idx_admin_activity_user ON admin_activity(admin_user_id, created_at DESC);
CREATE INDEX idx_maintenance_active ON maintenance_windows(is_active) WHERE is_active = true;

-- Helper function to check feature flag for a user/tenant
CREATE OR REPLACE FUNCTION check_feature_flag(
  p_flag_key VARCHAR,
  p_tenant_id UUID DEFAULT NULL,
  p_user_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  v_flag RECORD;
  v_hash_input TEXT;
  v_hash_value INTEGER;
BEGIN
  -- Get the flag
  SELECT * INTO v_flag FROM feature_flags WHERE flag_key = p_flag_key AND enabled = true;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Check user override first
  IF p_user_id IS NOT NULL AND v_flag.user_overrides ? p_user_id::TEXT THEN
    RETURN (v_flag.user_overrides->>(p_user_id::TEXT))::BOOLEAN;
  END IF;

  -- Check tenant override
  IF p_tenant_id IS NOT NULL AND v_flag.tenant_overrides ? p_tenant_id::TEXT THEN
    RETURN (v_flag.tenant_overrides->>(p_tenant_id::TEXT))::BOOLEAN;
  END IF;

  -- Check rollout percentage using stable hash
  IF v_flag.rollout_percentage = 100 THEN
    RETURN true;
  ELSIF v_flag.rollout_percentage = 0 THEN
    RETURN false;
  ELSE
    -- Create stable hash from user or tenant ID
    v_hash_input := COALESCE(p_user_id::TEXT, p_tenant_id::TEXT, 'anonymous');
    v_hash_value := abs(hashtext(v_flag_key || v_hash_input)) % 100;
    RETURN v_hash_value < v_flag.rollout_percentage;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to record job run
CREATE OR REPLACE FUNCTION record_job_run(
  p_job_name VARCHAR,
  p_job_type VARCHAR,
  p_metadata JSONB DEFAULT '{}'
) RETURNS UUID AS $$
DECLARE
  v_job_id UUID;
BEGIN
  INSERT INTO job_runs (job_name, job_type, status, metadata)
  VALUES (p_job_name, p_job_type, 'running', p_metadata)
  RETURNING id INTO v_job_id;

  RETURN v_job_id;
END;
$$ LANGUAGE plpgsql;

-- Function to complete job run
CREATE OR REPLACE FUNCTION complete_job_run(
  p_job_id UUID,
  p_status VARCHAR,
  p_error_message TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL
) RETURNS VOID AS $$
BEGIN
  UPDATE job_runs
  SET
    status = p_status,
    completed_at = NOW(),
    duration_ms = EXTRACT(EPOCH FROM (NOW() - started_at)) * 1000,
    error_message = p_error_message,
    metadata = COALESCE(p_metadata, metadata)
  WHERE id = p_job_id;
END;
$$ LANGUAGE plpgsql;

-- Function to enqueue webhook to DLQ
CREATE OR REPLACE FUNCTION enqueue_webhook_dlq(
  p_url TEXT,
  p_payload JSONB,
  p_error TEXT,
  p_tenant_id UUID DEFAULT NULL,
  p_headers JSONB DEFAULT '{}',
  p_entity_type VARCHAR DEFAULT NULL,
  p_entity_id UUID DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_dlq_id UUID;
BEGIN
  INSERT INTO webhook_dlq (
    webhook_url,
    payload,
    error_message,
    tenant_id,
    headers,
    related_entity_type,
    related_entity_id,
    next_retry_at
  )
  VALUES (
    p_url,
    p_payload,
    p_error,
    p_tenant_id,
    p_headers,
    p_entity_type,
    p_entity_id,
    NOW() + INTERVAL '5 minutes'
  )
  RETURNING id INTO v_dlq_id;

  RETURN v_dlq_id;
END;
$$ LANGUAGE plpgsql;

-- RLS Policies for admin tables (admin-only access)
ALTER TABLE job_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_dlq ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_windows ENABLE ROW LEVEL SECURITY;

-- Admin-only policies (using a helper function to check admin status)
CREATE OR REPLACE FUNCTION is_system_admin(p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if user is a system admin
  -- This could check a system_admins table or specific role
  RETURN EXISTS (
    SELECT 1 FROM tenant_members
    WHERE user_id = p_user_id
    AND tenant_id = '00000000-0000-0000-0000-000000000000'::UUID -- System tenant
    AND role = 'owner'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply admin-only policies
CREATE POLICY admin_job_runs ON job_runs
  FOR ALL USING (is_system_admin(auth.uid()));

CREATE POLICY admin_webhook_dlq ON webhook_dlq
  FOR ALL USING (is_system_admin(auth.uid()));

CREATE POLICY admin_feature_flags_read ON feature_flags
  FOR SELECT USING (true); -- Everyone can read flags

CREATE POLICY admin_feature_flags_write ON feature_flags
  FOR ALL USING (is_system_admin(auth.uid()));

CREATE POLICY admin_system_metrics ON system_metrics
  FOR ALL USING (is_system_admin(auth.uid()));

CREATE POLICY admin_activity ON admin_activity
  FOR ALL USING (is_system_admin(auth.uid()));

CREATE POLICY admin_maintenance ON maintenance_windows
  FOR SELECT USING (true); -- Everyone can see maintenance windows

CREATE POLICY admin_maintenance_write ON maintenance_windows
  FOR ALL USING (is_system_admin(auth.uid()));
-- Mailing Quotas and Suppression Lists

-- Tenant mailing quotas with sliding window
CREATE TABLE IF NOT EXISTS mailing_quotas (
  tenant_id UUID PRIMARY KEY REFERENCES tenants(id),
  daily_limit INTEGER NOT NULL DEFAULT 10000,
  hourly_limit INTEGER NOT NULL DEFAULT 1000,
  monthly_limit INTEGER NOT NULL DEFAULT 250000,
  rate_limit_per_second INTEGER NOT NULL DEFAULT 10,
  current_daily_usage INTEGER NOT NULL DEFAULT 0,
  current_hourly_usage INTEGER NOT NULL DEFAULT 0,
  current_monthly_usage INTEGER NOT NULL DEFAULT 0,
  daily_reset_at TIMESTAMPTZ NOT NULL DEFAULT date_trunc('day', NOW() + INTERVAL '1 day'),
  hourly_reset_at TIMESTAMPTZ NOT NULL DEFAULT date_trunc('hour', NOW() + INTERVAL '1 hour'),
  monthly_reset_at TIMESTAMPTZ NOT NULL DEFAULT date_trunc('month', NOW() + INTERVAL '1 month'),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sliding window rate limiter
CREATE TABLE IF NOT EXISTS mailing_rate_limiter (
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  window_start TIMESTAMPTZ NOT NULL,
  window_end TIMESTAMPTZ NOT NULL,
  emails_sent INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, window_start)
);

CREATE INDEX idx_rate_limiter_window ON mailing_rate_limiter(tenant_id, window_end DESC);

-- Global suppression list (bounces, complaints, unsubscribes)
CREATE TABLE IF NOT EXISTS email_suppression_list (
  email TEXT NOT NULL,
  tenant_id UUID REFERENCES tenants(id),  -- NULL for global suppression
  suppression_type TEXT NOT NULL CHECK (suppression_type IN ('bounce', 'complaint', 'unsubscribe', 'manual')),
  reason TEXT,
  source TEXT,  -- e.g., 'ses', 'sendgrid', 'manual', 'user_action'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,  -- NULL for permanent suppression
  PRIMARY KEY (email, COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::UUID))
);

CREATE INDEX idx_suppression_email ON email_suppression_list(email);
CREATE INDEX idx_suppression_tenant ON email_suppression_list(tenant_id, suppression_type);
CREATE INDEX idx_suppression_expires ON email_suppression_list(expires_at) WHERE expires_at IS NOT NULL;

-- Bounce tracking
CREATE TABLE IF NOT EXISTS email_bounces (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  email TEXT NOT NULL,
  bounce_type TEXT NOT NULL CHECK (bounce_type IN ('hard', 'soft', 'block', 'complaint')),
  bounce_subtype TEXT,
  message_id TEXT,
  campaign_id UUID REFERENCES mailing_campaigns(id),
  provider_response TEXT,
  occurred_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_bounces_email ON email_bounces(email, occurred_at DESC);
CREATE INDEX idx_bounces_tenant ON email_bounces(tenant_id, occurred_at DESC);

-- Function to check quota availability
CREATE OR REPLACE FUNCTION check_mailing_quota(
  p_tenant UUID,
  p_count INTEGER DEFAULT 1
)
RETURNS BOOLEAN LANGUAGE plpgsql AS $$
DECLARE
  v_quota RECORD;
  v_available BOOLEAN := true;
BEGIN
  -- Get or create quota record
  INSERT INTO mailing_quotas(tenant_id)
  VALUES (p_tenant)
  ON CONFLICT (tenant_id) DO NOTHING;

  -- Get current quota with lock
  SELECT * INTO v_quota
  FROM mailing_quotas
  WHERE tenant_id = p_tenant
  FOR UPDATE;

  -- Reset counters if needed
  IF v_quota.daily_reset_at <= NOW() THEN
    UPDATE mailing_quotas
    SET
      current_daily_usage = 0,
      daily_reset_at = date_trunc('day', NOW() + INTERVAL '1 day')
    WHERE tenant_id = p_tenant;
    v_quota.current_daily_usage := 0;
  END IF;

  IF v_quota.hourly_reset_at <= NOW() THEN
    UPDATE mailing_quotas
    SET
      current_hourly_usage = 0,
      hourly_reset_at = date_trunc('hour', NOW() + INTERVAL '1 hour')
    WHERE tenant_id = p_tenant;
    v_quota.current_hourly_usage := 0;
  END IF;

  IF v_quota.monthly_reset_at <= NOW() THEN
    UPDATE mailing_quotas
    SET
      current_monthly_usage = 0,
      monthly_reset_at = date_trunc('month', NOW() + INTERVAL '1 month')
    WHERE tenant_id = p_tenant;
    v_quota.current_monthly_usage := 0;
  END IF;

  -- Check limits
  IF v_quota.current_daily_usage + p_count > v_quota.daily_limit THEN
    v_available := false;
  END IF;

  IF v_quota.current_hourly_usage + p_count > v_quota.hourly_limit THEN
    v_available := false;
  END IF;

  IF v_quota.current_monthly_usage + p_count > v_quota.monthly_limit THEN
    v_available := false;
  END IF;

  -- Check rate limit (sliding window)
  DECLARE
    v_window_count INTEGER;
  BEGIN
    SELECT COALESCE(SUM(emails_sent), 0) INTO v_window_count
    FROM mailing_rate_limiter
    WHERE tenant_id = p_tenant
      AND window_end > NOW() - INTERVAL '1 second';

    IF v_window_count + p_count > v_quota.rate_limit_per_second THEN
      v_available := false;
    END IF;
  END;

  RETURN v_available;
END;
$$;

-- Function to consume quota
CREATE OR REPLACE FUNCTION consume_mailing_quota(
  p_tenant UUID,
  p_count INTEGER DEFAULT 1
)
RETURNS BOOLEAN LANGUAGE plpgsql AS $$
DECLARE
  v_success BOOLEAN;
BEGIN
  -- Check quota first
  v_success := check_mailing_quota(p_tenant, p_count);

  IF v_success THEN
    -- Update counters
    UPDATE mailing_quotas
    SET
      current_daily_usage = current_daily_usage + p_count,
      current_hourly_usage = current_hourly_usage + p_count,
      current_monthly_usage = current_monthly_usage + p_count,
      updated_at = NOW()
    WHERE tenant_id = p_tenant;

    -- Update rate limiter
    INSERT INTO mailing_rate_limiter(
      tenant_id, window_start, window_end, emails_sent
    )
    VALUES (
      p_tenant,
      date_trunc('second', NOW()),
      date_trunc('second', NOW()) + INTERVAL '1 second',
      p_count
    )
    ON CONFLICT (tenant_id, window_start)
    DO UPDATE SET emails_sent = mailing_rate_limiter.emails_sent + p_count;

    -- Clean old rate limiter entries
    DELETE FROM mailing_rate_limiter
    WHERE tenant_id = p_tenant
      AND window_end < NOW() - INTERVAL '5 seconds';
  END IF;

  RETURN v_success;
END;
$$;

-- Function to check if email is suppressed
CREATE OR REPLACE FUNCTION is_email_suppressed(
  p_email TEXT,
  p_tenant UUID DEFAULT NULL
)
RETURNS BOOLEAN LANGUAGE plpgsql AS $$
DECLARE
  v_suppressed BOOLEAN := false;
BEGIN
  -- Check global suppression
  SELECT EXISTS(
    SELECT 1 FROM email_suppression_list
    WHERE email = lower(p_email)
      AND tenant_id IS NULL
      AND (expires_at IS NULL OR expires_at > NOW())
  ) INTO v_suppressed;

  -- Check tenant-specific suppression if not globally suppressed
  IF NOT v_suppressed AND p_tenant IS NOT NULL THEN
    SELECT EXISTS(
      SELECT 1 FROM email_suppression_list
      WHERE email = lower(p_email)
        AND tenant_id = p_tenant
        AND (expires_at IS NULL OR expires_at > NOW())
    ) INTO v_suppressed;
  END IF;

  RETURN v_suppressed;
END;
$$;

-- Function to add email to suppression list
CREATE OR REPLACE FUNCTION add_to_suppression_list(
  p_email TEXT,
  p_type TEXT,
  p_tenant UUID DEFAULT NULL,
  p_reason TEXT DEFAULT NULL,
  p_source TEXT DEFAULT 'manual',
  p_expires_in INTERVAL DEFAULT NULL
)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  v_expires_at TIMESTAMPTZ := NULL;
BEGIN
  IF p_expires_in IS NOT NULL THEN
    v_expires_at := NOW() + p_expires_in;
  END IF;

  INSERT INTO email_suppression_list(
    email, tenant_id, suppression_type, reason, source, expires_at
  )
  VALUES (
    lower(p_email), p_tenant, p_type, p_reason, p_source, v_expires_at
  )
  ON CONFLICT (email, COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::UUID))
  DO UPDATE SET
    suppression_type = p_type,
    reason = COALESCE(p_reason, email_suppression_list.reason),
    source = p_source,
    expires_at = v_expires_at,
    created_at = NOW();
END;
$$;

-- Function to process bounce webhook
CREATE OR REPLACE FUNCTION process_email_bounce(
  p_tenant UUID,
  p_email TEXT,
  p_bounce_type TEXT,
  p_message_id TEXT DEFAULT NULL,
  p_campaign_id UUID DEFAULT NULL,
  p_provider_response TEXT DEFAULT NULL
)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  -- Record bounce
  INSERT INTO email_bounces(
    tenant_id, email, bounce_type, message_id,
    campaign_id, provider_response
  )
  VALUES (
    p_tenant, lower(p_email), p_bounce_type, p_message_id,
    p_campaign_id, p_provider_response
  );

  -- Add to suppression list based on bounce type
  IF p_bounce_type = 'hard' THEN
    -- Permanent suppression for hard bounces
    PERFORM add_to_suppression_list(
      p_email, 'bounce', p_tenant,
      'Hard bounce: ' || COALESCE(p_provider_response, 'Address does not exist'),
      'webhook'
    );
  ELSIF p_bounce_type = 'complaint' THEN
    -- Permanent suppression for complaints
    PERFORM add_to_suppression_list(
      p_email, 'complaint', p_tenant,
      'User marked as spam',
      'webhook'
    );
  ELSIF p_bounce_type = 'soft' THEN
    -- Check if too many soft bounces
    IF (
      SELECT COUNT(*) FROM email_bounces
      WHERE email = lower(p_email)
        AND tenant_id = p_tenant
        AND bounce_type = 'soft'
        AND occurred_at > NOW() - INTERVAL '30 days'
    ) >= 5 THEN
      -- Suppress for 30 days after 5 soft bounces
      PERFORM add_to_suppression_list(
        p_email, 'bounce', p_tenant,
        'Multiple soft bounces',
        'webhook',
        INTERVAL '30 days'
      );
    END IF;
  END IF;
END;
$$;

-- Function to clean suppressed emails from queue
CREATE OR REPLACE FUNCTION clean_suppressed_from_queue(p_tenant UUID)
RETURNS INTEGER LANGUAGE plpgsql AS $$
DECLARE
  v_removed INTEGER;
BEGIN
  WITH removed AS (
    DELETE FROM mailing_queue
    WHERE tenant_id = p_tenant
      AND status = 'pending'
      AND is_email_suppressed(recipient_email, p_tenant)
    RETURNING id
  )
  SELECT COUNT(*) INTO v_removed FROM removed;

  RETURN v_removed;
END;
$$;

-- View for quota dashboard
CREATE OR REPLACE VIEW mailing_quota_status AS
SELECT
  q.tenant_id,
  t.name AS tenant_name,
  q.daily_limit,
  q.current_daily_usage,
  q.daily_limit - q.current_daily_usage AS daily_remaining,
  ROUND((q.current_daily_usage::NUMERIC / NULLIF(q.daily_limit, 0)) * 100, 2) AS daily_usage_pct,
  q.hourly_limit,
  q.current_hourly_usage,
  q.hourly_limit - q.current_hourly_usage AS hourly_remaining,
  ROUND((q.current_hourly_usage::NUMERIC / NULLIF(q.hourly_limit, 0)) * 100, 2) AS hourly_usage_pct,
  q.monthly_limit,
  q.current_monthly_usage,
  q.monthly_limit - q.current_monthly_usage AS monthly_remaining,
  ROUND((q.current_monthly_usage::NUMERIC / NULLIF(q.monthly_limit, 0)) * 100, 2) AS monthly_usage_pct,
  q.daily_reset_at,
  q.hourly_reset_at,
  q.monthly_reset_at
FROM mailing_quotas q
JOIN tenants t ON t.id = q.tenant_id;

-- Automatic cleanup of expired suppressions
CREATE OR REPLACE FUNCTION cleanup_expired_suppressions()
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM email_suppression_list
  WHERE expires_at IS NOT NULL
    AND expires_at < NOW();

  -- Clean old rate limiter entries
  DELETE FROM mailing_rate_limiter
  WHERE window_end < NOW() - INTERVAL '1 minute';
END;
$$;
-- Mailing Segments and A/B Testing Schema

-- Create mailing campaigns table if not exists
CREATE TABLE IF NOT EXISTS mailing_campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_html TEXT,
  body_text TEXT,
  from_email TEXT NOT NULL,
  from_name TEXT,
  reply_to TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'paused', 'cancelled')),
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create mailing recipients table if not exists
CREATE TABLE IF NOT EXISTS mailing_recipients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  email TEXT NOT NULL,
  name TEXT,
  unsubscribed BOOLEAN DEFAULT FALSE,
  unsubscribed_at TIMESTAMPTZ,
  meta JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tenant_id, email)
);

-- Create mailing messages table if not exists
CREATE TABLE IF NOT EXISTS mailing_messages (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  campaign_id UUID REFERENCES mailing_campaigns(id),
  to_email TEXT NOT NULL,
  status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'delivered', 'opened', 'clicked', 'bounced', 'complained', 'unsubscribed')),
  provider_id TEXT,
  error TEXT,
  sent_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Segment definitions (with filter DSL or static lists)
CREATE TABLE IF NOT EXISTS mailing_segments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  name TEXT NOT NULL,
  description TEXT,
  filter JSONB,                             -- e.g., {"and":[{"field":"tag","op":"in","values":["vip"]}]}
  dsl JSONB,                                 -- DSL for complex queries
  preview_count INTEGER DEFAULT 0,
  materialized_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Segment members (materialized)
CREATE TABLE IF NOT EXISTS mailing_segment_members (
  segment_id UUID REFERENCES mailing_segments(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (segment_id, email)
);

-- A/B Testing experiments
CREATE TABLE IF NOT EXISTS mailing_experiments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  campaign_id UUID NOT NULL REFERENCES mailing_campaigns(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  traffic INTEGER NOT NULL DEFAULT 100 CHECK (traffic >= 0 AND traffic <= 100), -- % of recipients in experiment
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'running', 'completed', 'cancelled')),
  winner_variant TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Experiment variants
CREATE TABLE IF NOT EXISTS mailing_experiment_variants (
  id BIGSERIAL PRIMARY KEY,
  experiment_id UUID NOT NULL REFERENCES mailing_experiments(id) ON DELETE CASCADE,
  key TEXT NOT NULL,                        -- 'A', 'B', 'C', etc.
  weight INTEGER NOT NULL CHECK (weight > 0), -- Distribution weight (sum to 100)
  subject TEXT,
  body_html TEXT,
  body_text TEXT,
  from_name TEXT,
  metrics JSONB DEFAULT '{}',               -- Performance metrics
  UNIQUE(experiment_id, key)
);

-- Exposure and engagement tracking
CREATE TABLE IF NOT EXISTS mailing_exposures (
  id BIGSERIAL PRIMARY KEY,
  experiment_id UUID NOT NULL REFERENCES mailing_experiments(id),
  variant_key TEXT NOT NULL,
  email TEXT NOT NULL,
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  opened BOOLEAN DEFAULT FALSE,
  opened_at TIMESTAMPTZ,
  clicked BOOLEAN DEFAULT FALSE,
  clicked_at TIMESTAMPTZ,
  converted BOOLEAN DEFAULT FALSE,
  converted_at TIMESTAMPTZ,
  unsubscribed BOOLEAN DEFAULT FALSE,
  unsubscribed_at TIMESTAMPTZ,
  UNIQUE (experiment_id, email)
);

-- Function to materialize segment members
CREATE OR REPLACE FUNCTION segment_materialize(p_segment UUID)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  v_tenant_id UUID;
  v_filter JSONB;
BEGIN
  SELECT tenant_id, filter INTO v_tenant_id, v_filter
  FROM mailing_segments WHERE id = p_segment;

  -- Clear existing members
  DELETE FROM mailing_segment_members WHERE segment_id = p_segment;

  -- Simple example: Insert based on filter
  -- In production, parse v_filter JSON to build dynamic WHERE clause
  INSERT INTO mailing_segment_members(segment_id, email)
  SELECT p_segment, email
  FROM mailing_recipients
  WHERE tenant_id = v_tenant_id
    AND COALESCE(unsubscribed, FALSE) = FALSE;

  -- Update materialized timestamp
  UPDATE mailing_segments
  SET materialized_at = NOW(),
      preview_count = (SELECT COUNT(*) FROM mailing_segment_members WHERE segment_id = p_segment)
  WHERE id = p_segment;
END;
$$;

-- Function to distribute recipients for A/B test
CREATE OR REPLACE FUNCTION distribute_ab_test(
  p_experiment_id UUID,
  p_emails TEXT[]
) RETURNS TABLE(email TEXT, variant_key TEXT) LANGUAGE plpgsql AS $$
DECLARE
  v_traffic INTEGER;
  v_variants RECORD;
  v_total_weight INTEGER;
BEGIN
  -- Get experiment traffic percentage
  SELECT traffic INTO v_traffic
  FROM mailing_experiments WHERE id = p_experiment_id;

  -- Get total weight of variants
  SELECT SUM(weight) INTO v_total_weight
  FROM mailing_experiment_variants WHERE experiment_id = p_experiment_id;

  -- Distribute emails to variants
  RETURN QUERY
  WITH email_list AS (
    SELECT unnest(p_emails) AS email
  ),
  hashed AS (
    SELECT
      email,
      abs(hashtext(email || p_experiment_id::TEXT)) % 10000 AS hash_value
    FROM email_list
  ),
  in_experiment AS (
    SELECT
      email,
      hash_value,
      CASE
        WHEN (hash_value % 100) < v_traffic THEN TRUE
        ELSE FALSE
      END AS in_test
    FROM hashed
  ),
  variant_assignment AS (
    SELECT
      ie.email,
      CASE
        WHEN NOT ie.in_test THEN 'control'
        ELSE (
          SELECT v.key
          FROM mailing_experiment_variants v
          WHERE v.experiment_id = p_experiment_id
          ORDER BY v.id
          LIMIT 1
          OFFSET (
            SELECT COUNT(*)
            FROM mailing_experiment_variants v2
            WHERE v2.experiment_id = p_experiment_id
              AND v2.id < v.id
              AND (SELECT SUM(weight) FROM mailing_experiment_variants v3
                   WHERE v3.experiment_id = p_experiment_id AND v3.id <= v2.id) >
                  (ie.hash_value % v_total_weight)
          )
        )
      END AS variant_key
    FROM in_experiment ie
  )
  SELECT email, COALESCE(variant_key, 'A') AS variant_key
  FROM variant_assignment;
END;
$$;

-- Indexes for performance
CREATE INDEX idx_mailing_segments_tenant ON mailing_segments(tenant_id);
CREATE INDEX idx_mailing_segment_members_segment ON mailing_segment_members(segment_id);
CREATE INDEX idx_mailing_recipients_tenant_email ON mailing_recipients(tenant_id, email);
CREATE INDEX idx_mailing_recipients_unsub ON mailing_recipients(tenant_id, unsubscribed);
CREATE INDEX idx_mailing_experiments_campaign ON mailing_experiments(campaign_id);
CREATE INDEX idx_mailing_exposures_experiment ON mailing_exposures(experiment_id, variant_key);
CREATE INDEX idx_mailing_exposures_email ON mailing_exposures(email);
CREATE INDEX idx_mailing_messages_campaign ON mailing_messages(campaign_id);
CREATE INDEX idx_mailing_messages_status ON mailing_messages(status) WHERE status = 'queued';
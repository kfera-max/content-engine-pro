-- Analytics Funnels and Cohort Analysis Schema

-- Create analytics events table if not exists
CREATE TABLE IF NOT EXISTS analytics_events (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  user_id UUID,
  user_key TEXT,
  session_id TEXT,
  ts TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  event TEXT NOT NULL,
  path TEXT,
  referrer TEXT,
  ua TEXT,
  ip TEXT,
  meta JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Funnel definitions (ordered steps)
CREATE TABLE IF NOT EXISTS analytics_funnels (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Funnel steps with optional filters
CREATE TABLE IF NOT EXISTS analytics_funnel_steps (
  id BIGSERIAL PRIMARY KEY,
  funnel_id UUID NOT NULL REFERENCES analytics_funnels(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  step_name TEXT NOT NULL,
  event TEXT NOT NULL,                      -- Event name to match
  filter JSONB,                             -- Additional property filters
  UNIQUE(funnel_id, step_order)
);

-- Funnel results (daily cache)
CREATE TABLE IF NOT EXISTS analytics_funnels_daily (
  funnel_id UUID NOT NULL REFERENCES analytics_funnels(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  step_order INTEGER NOT NULL,
  users INTEGER NOT NULL DEFAULT 0,
  conversion_rate DECIMAL(5, 2),
  PRIMARY KEY(funnel_id, day, step_order)
);

-- Cohort retention (monthly)
CREATE TABLE IF NOT EXISTS analytics_cohorts_monthly (
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  cohort_month DATE NOT NULL,               -- Month when users joined
  month_offset INTEGER NOT NULL,            -- Months since joining (0, 1, 2...)
  active_users INTEGER NOT NULL DEFAULT 0,
  retention_rate DECIMAL(5, 2),
  PRIMARY KEY (tenant_id, cohort_month, month_offset)
);

-- User path analysis
CREATE TABLE IF NOT EXISTS analytics_paths_daily (
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  day DATE NOT NULL,
  path TEXT NOT NULL,                       -- e.g., 'landing > category > signup'
  occurrences INTEGER NOT NULL DEFAULT 0,
  unique_users INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(tenant_id, day, path)
);

-- Function to calculate funnel conversion
CREATE OR REPLACE FUNCTION funnel_rollup(p_funnel UUID, p_from DATE, p_to DATE)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  v_tenant_id UUID;
  v_step RECORD;
  v_prev_users INTEGER;
BEGIN
  -- Get tenant ID
  SELECT tenant_id INTO v_tenant_id FROM analytics_funnels WHERE id = p_funnel;

  -- Clear existing data for date range
  DELETE FROM analytics_funnels_daily
  WHERE funnel_id = p_funnel AND day BETWEEN p_from AND p_to;

  -- Process each step
  FOR v_step IN
    SELECT id, step_order, event, filter
    FROM analytics_funnel_steps
    WHERE funnel_id = p_funnel
    ORDER BY step_order
  LOOP
    -- Insert daily funnel data
    INSERT INTO analytics_funnels_daily(funnel_id, day, step_order, users)
    SELECT
      p_funnel,
      date_trunc('day', ts)::DATE,
      v_step.step_order,
      COUNT(DISTINCT COALESCE(user_id::TEXT, user_key))
    FROM analytics_events
    WHERE tenant_id = v_tenant_id
      AND event = v_step.event
      AND ts::DATE BETWEEN p_from AND p_to
      AND (v_step.filter IS NULL OR meta @> v_step.filter)
    GROUP BY date_trunc('day', ts)::DATE;
  END LOOP;

  -- Calculate conversion rates
  UPDATE analytics_funnels_daily f1
  SET conversion_rate = CASE
    WHEN f0.users > 0 THEN ROUND((f1.users::NUMERIC / f0.users) * 100, 2)
    ELSE 0
  END
  FROM analytics_funnels_daily f0
  WHERE f1.funnel_id = p_funnel
    AND f0.funnel_id = f1.funnel_id
    AND f0.day = f1.day
    AND f0.step_order = 1
    AND f1.step_order > 1;
END;
$$;

-- Function to calculate cohort retention
CREATE OR REPLACE FUNCTION cohorts_monthly_rollup(p_tenant UUID, p_from DATE, p_to DATE)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  -- Clear existing data
  DELETE FROM analytics_cohorts_monthly
  WHERE tenant_id = p_tenant
    AND cohort_month BETWEEN date_trunc('month', p_from) AND date_trunc('month', p_to);

  -- Calculate cohort retention
  WITH signups AS (
    -- Users who signed up in each month
    SELECT
      date_trunc('month', ts)::DATE AS cohort_month,
      COALESCE(user_id::TEXT, user_key) AS user_identifier
    FROM analytics_events
    WHERE tenant_id = p_tenant
      AND event = 'signup'
      AND ts::DATE BETWEEN p_from AND p_to
    GROUP BY 1, 2
  ),
  activity AS (
    -- All user activity
    SELECT
      COALESCE(user_id::TEXT, user_key) AS user_identifier,
      date_trunc('month', ts)::DATE AS activity_month
    FROM analytics_events
    WHERE tenant_id = p_tenant
    GROUP BY 1, 2
  ),
  retention AS (
    SELECT
      s.cohort_month,
      EXTRACT(MONTH FROM age(a.activity_month, s.cohort_month))::INTEGER AS month_offset,
      COUNT(DISTINCT s.user_identifier) AS active_users
    FROM signups s
    JOIN activity a ON a.user_identifier = s.user_identifier
      AND a.activity_month >= s.cohort_month
    GROUP BY 1, 2
  ),
  cohort_sizes AS (
    SELECT cohort_month, COUNT(DISTINCT user_identifier) AS cohort_size
    FROM signups
    GROUP BY 1
  )
  INSERT INTO analytics_cohorts_monthly(tenant_id, cohort_month, month_offset, active_users, retention_rate)
  SELECT
    p_tenant,
    r.cohort_month,
    r.month_offset,
    r.active_users,
    ROUND((r.active_users::NUMERIC / cs.cohort_size) * 100, 2)
  FROM retention r
  JOIN cohort_sizes cs ON cs.cohort_month = r.cohort_month;
END;
$$;

-- Function to analyze user paths
CREATE OR REPLACE FUNCTION paths_rollup(p_tenant UUID, p_from DATE, p_to DATE, p_path_length INTEGER DEFAULT 3)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  -- Clear existing data
  DELETE FROM analytics_paths_daily
  WHERE tenant_id = p_tenant AND day BETWEEN p_from AND p_to;

  -- Calculate paths
  WITH sessions AS (
    SELECT
      date_trunc('day', ts)::DATE AS day,
      session_id,
      COALESCE(user_id::TEXT, user_key) AS user_identifier,
      array_agg(event ORDER BY ts) AS events
    FROM analytics_events
    WHERE tenant_id = p_tenant
      AND ts::DATE BETWEEN p_from AND p_to
      AND session_id IS NOT NULL
    GROUP BY 1, 2, 3
  ),
  paths AS (
    SELECT
      day,
      array_to_string(events[1:p_path_length], ' > ') AS path,
      COUNT(*) AS occurrences,
      COUNT(DISTINCT user_identifier) AS unique_users
    FROM sessions
    WHERE array_length(events, 1) >= p_path_length
    GROUP BY 1, 2
  )
  INSERT INTO analytics_paths_daily(tenant_id, day, path, occurrences, unique_users)
  SELECT p_tenant, day, path, occurrences, unique_users
  FROM paths;
END;
$$;

-- Function to calculate funnel with attribute filters
CREATE OR REPLACE FUNCTION funnel_rollup_attr(p_funnel UUID, p_from DATE, p_to DATE)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  v_tenant_id UUID;
  v_step RECORD;
BEGIN
  -- Get tenant ID
  SELECT tenant_id INTO v_tenant_id FROM analytics_funnels WHERE id = p_funnel;

  -- Clear existing data
  DELETE FROM analytics_funnels_daily
  WHERE funnel_id = p_funnel AND day BETWEEN p_from AND p_to;

  -- Process each step with attribute filtering
  FOR v_step IN
    SELECT id, step_order, event, filter
    FROM analytics_funnel_steps
    WHERE funnel_id = p_funnel
    ORDER BY step_order
  LOOP
    INSERT INTO analytics_funnels_daily(funnel_id, day, step_order, users)
    SELECT
      p_funnel,
      date_trunc('day', ts)::DATE,
      v_step.step_order,
      COUNT(DISTINCT COALESCE(user_id::TEXT, user_key))
    FROM analytics_events
    WHERE tenant_id = v_tenant_id
      AND event = v_step.event
      AND ts::DATE BETWEEN p_from AND p_to
      AND (v_step.filter IS NULL OR meta @> v_step.filter)  -- JSONB containment for attribute filtering
    GROUP BY date_trunc('day', ts)::DATE;
  END LOOP;

  -- Calculate conversion rates
  WITH first_step AS (
    SELECT day, users AS first_step_users
    FROM analytics_funnels_daily
    WHERE funnel_id = p_funnel AND step_order = 1
  )
  UPDATE analytics_funnels_daily f
  SET conversion_rate = CASE
    WHEN fs.first_step_users > 0 THEN ROUND((f.users::NUMERIC / fs.first_step_users) * 100, 2)
    ELSE 0
  END
  FROM first_step fs
  WHERE f.funnel_id = p_funnel
    AND f.day = fs.day
    AND f.step_order > 1;
END;
$$;

-- Indexes for performance
CREATE INDEX idx_analytics_events_tenant_ts ON analytics_events(tenant_id, ts DESC);
CREATE INDEX idx_analytics_events_event ON analytics_events(event, ts DESC);
CREATE INDEX idx_analytics_events_session ON analytics_events(tenant_id, session_id, ts);
CREATE INDEX idx_analytics_events_user ON analytics_events(tenant_id, user_id, ts);
CREATE INDEX idx_analytics_events_meta_gin ON analytics_events USING gin(meta);

CREATE INDEX idx_analytics_funnels_tenant ON analytics_funnels(tenant_id);
CREATE INDEX idx_analytics_funnel_steps_funnel ON analytics_funnel_steps(funnel_id, step_order);
CREATE INDEX idx_analytics_funnels_daily_funnel ON analytics_funnels_daily(funnel_id, day);
CREATE INDEX idx_analytics_cohorts_monthly_tenant ON analytics_cohorts_monthly(tenant_id, cohort_month);
CREATE INDEX idx_analytics_paths_daily_tenant ON analytics_paths_daily(tenant_id, day);
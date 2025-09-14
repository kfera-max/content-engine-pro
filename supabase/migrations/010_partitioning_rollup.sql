-- Partitioning and Incremental Rollup for Scale

-- Convert analytics_events to partitioned table (monthly RANGE partitions)
-- Note: This requires recreating the table if it already exists
DO $$
BEGIN
  -- Check if table is already partitioned
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_partitioned_table p ON c.oid = p.partrelid
    WHERE c.relname = 'analytics_events'
  ) THEN
    -- Rename existing table
    ALTER TABLE IF EXISTS analytics_events RENAME TO analytics_events_old;

    -- Create partitioned table
    CREATE TABLE analytics_events (
      id BIGSERIAL,
      tenant_id UUID NOT NULL,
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
      created_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (id, ts)
    ) PARTITION BY RANGE (ts);

    -- Create indexes on partitioned table
    CREATE INDEX idx_analytics_events_tenant_ts ON analytics_events(tenant_id, ts DESC);
    CREATE INDEX idx_analytics_events_event ON analytics_events(event, ts DESC);
    CREATE INDEX idx_analytics_events_session ON analytics_events(tenant_id, session_id, ts);
    CREATE INDEX idx_analytics_events_user ON analytics_events(tenant_id, user_id, ts);
    CREATE INDEX idx_analytics_events_meta_gin ON analytics_events USING gin(meta);

    -- Copy data from old table if it exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'analytics_events_old') THEN
      INSERT INTO analytics_events SELECT * FROM analytics_events_old;
      DROP TABLE analytics_events_old;
    END IF;
  END IF;
END $$;

-- Function to automatically create monthly partitions
CREATE OR REPLACE FUNCTION create_monthly_partition(
  p_table_name TEXT,
  p_month DATE
)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  v_partition_name TEXT;
  v_start_date DATE;
  v_end_date DATE;
BEGIN
  v_partition_name := p_table_name || '_' || to_char(p_month, 'YYYY_MM');
  v_start_date := date_trunc('month', p_month);
  v_end_date := v_start_date + INTERVAL '1 month';

  -- Check if partition already exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_class WHERE relname = v_partition_name
  ) THEN
    EXECUTE format(
      'CREATE TABLE %I PARTITION OF %I FOR VALUES FROM (%L) TO (%L)',
      v_partition_name, p_table_name, v_start_date, v_end_date
    );
  END IF;
END;
$$;

-- Create partitions for next 12 months
DO $$
DECLARE
  v_date DATE := date_trunc('month', CURRENT_DATE);
BEGIN
  FOR i IN 0..11 LOOP
    PERFORM create_monthly_partition('analytics_events', v_date + (i || ' months')::INTERVAL);
  END LOOP;
END $$;

-- Watermark table for incremental processing
CREATE TABLE IF NOT EXISTS rollup_watermarks (
  rollup_name TEXT PRIMARY KEY,
  last_processed_ts TIMESTAMPTZ NOT NULL,
  last_run_at TIMESTAMPTZ DEFAULT NOW(),
  records_processed BIGINT DEFAULT 0,
  status TEXT DEFAULT 'idle' CHECK (status IN ('idle', 'running', 'failed')),
  error_message TEXT
);

-- Insert initial watermarks
INSERT INTO rollup_watermarks (rollup_name, last_processed_ts)
VALUES
  ('funnel_hourly', NOW() - INTERVAL '1 day'),
  ('cohort_daily', NOW() - INTERVAL '1 day'),
  ('path_hourly', NOW() - INTERVAL '1 day'),
  ('segment_daily', NOW() - INTERVAL '1 day')
ON CONFLICT (rollup_name) DO NOTHING;

-- Incremental funnel rollup function
CREATE OR REPLACE FUNCTION incremental_funnel_rollup()
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  v_watermark TIMESTAMPTZ;
  v_new_watermark TIMESTAMPTZ;
  v_records BIGINT;
BEGIN
  -- Get current watermark
  SELECT last_processed_ts INTO v_watermark
  FROM rollup_watermarks
  WHERE rollup_name = 'funnel_hourly'
  FOR UPDATE;

  -- Set status to running
  UPDATE rollup_watermarks
  SET status = 'running', last_run_at = NOW()
  WHERE rollup_name = 'funnel_hourly';

  -- Calculate new watermark (process up to 1 hour ago for completeness)
  v_new_watermark := date_trunc('hour', NOW() - INTERVAL '1 hour');

  -- Process new data for each funnel
  FOR funnel_rec IN
    SELECT id, tenant_id FROM analytics_funnels WHERE active = true
  LOOP
    -- Process each funnel step
    FOR step_rec IN
      SELECT * FROM analytics_funnel_steps
      WHERE funnel_id = funnel_rec.id
      ORDER BY step_order
    LOOP
      -- Aggregate new events
      INSERT INTO analytics_funnels_daily(funnel_id, day, step_order, users)
      SELECT
        funnel_rec.id,
        date_trunc('day', ts)::DATE,
        step_rec.step_order,
        COUNT(DISTINCT COALESCE(user_id::TEXT, user_key))
      FROM analytics_events
      WHERE tenant_id = funnel_rec.tenant_id
        AND event = step_rec.event
        AND ts > v_watermark
        AND ts <= v_new_watermark
        AND (step_rec.filter IS NULL OR meta @> step_rec.filter)
      GROUP BY date_trunc('day', ts)::DATE
      ON CONFLICT (funnel_id, day, step_order)
      DO UPDATE SET
        users = analytics_funnels_daily.users + EXCLUDED.users;
    END LOOP;
  END LOOP;

  -- Count processed records
  SELECT COUNT(*) INTO v_records
  FROM analytics_events
  WHERE ts > v_watermark AND ts <= v_new_watermark;

  -- Update watermark
  UPDATE rollup_watermarks
  SET
    last_processed_ts = v_new_watermark,
    status = 'idle',
    records_processed = records_processed + v_records,
    error_message = NULL
  WHERE rollup_name = 'funnel_hourly';

EXCEPTION WHEN OTHERS THEN
  -- Log error and set failed status
  UPDATE rollup_watermarks
  SET
    status = 'failed',
    error_message = SQLERRM
  WHERE rollup_name = 'funnel_hourly';
  RAISE;
END;
$$;

-- Incremental cohort rollup
CREATE OR REPLACE FUNCTION incremental_cohort_rollup()
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  v_watermark TIMESTAMPTZ;
  v_new_watermark TIMESTAMPTZ;
  v_tenant UUID;
BEGIN
  -- Get watermark
  SELECT last_processed_ts INTO v_watermark
  FROM rollup_watermarks
  WHERE rollup_name = 'cohort_daily'
  FOR UPDATE;

  UPDATE rollup_watermarks
  SET status = 'running', last_run_at = NOW()
  WHERE rollup_name = 'cohort_daily';

  v_new_watermark := date_trunc('day', NOW() - INTERVAL '1 day');

  -- Process each tenant
  FOR v_tenant IN SELECT DISTINCT tenant_id FROM analytics_events WHERE ts > v_watermark AND ts <= v_new_watermark
  LOOP
    -- Update cohort data incrementally
    WITH new_signups AS (
      SELECT
        date_trunc('month', ts)::DATE AS cohort_month,
        COALESCE(user_id::TEXT, user_key) AS user_identifier
      FROM analytics_events
      WHERE tenant_id = v_tenant
        AND event = 'signup'
        AND ts > v_watermark
        AND ts <= v_new_watermark
    ),
    activity AS (
      SELECT
        s.cohort_month,
        EXTRACT(MONTH FROM age(date_trunc('month', a.ts), s.cohort_month))::INTEGER AS month_offset,
        COUNT(DISTINCT s.user_identifier) AS active_users
      FROM new_signups s
      JOIN analytics_events a ON a.tenant_id = v_tenant
        AND COALESCE(a.user_id::TEXT, a.user_key) = s.user_identifier
        AND a.ts >= s.cohort_month
      GROUP BY s.cohort_month, month_offset
    )
    INSERT INTO analytics_cohorts_monthly(
      tenant_id, cohort_month, month_offset, active_users
    )
    SELECT v_tenant, cohort_month, month_offset, active_users
    FROM activity
    ON CONFLICT (tenant_id, cohort_month, month_offset)
    DO UPDATE SET
      active_users = analytics_cohorts_monthly.active_users + EXCLUDED.active_users;
  END LOOP;

  -- Update watermark
  UPDATE rollup_watermarks
  SET
    last_processed_ts = v_new_watermark,
    status = 'idle',
    error_message = NULL
  WHERE rollup_name = 'cohort_daily';

EXCEPTION WHEN OTHERS THEN
  UPDATE rollup_watermarks
  SET status = 'failed', error_message = SQLERRM
  WHERE rollup_name = 'cohort_daily';
  RAISE;
END;
$$;

-- Materialized view for segment performance
CREATE MATERIALIZED VIEW IF NOT EXISTS mailing_segment_cache AS
SELECT
  s.id AS segment_id,
  s.tenant_id,
  u.id AS user_id,
  u.email,
  u.full_name,
  NOW() AS cached_at
FROM mailing_segments s
CROSS JOIN LATERAL (
  SELECT * FROM users
  WHERE tenant_id = s.tenant_id
    AND (
      -- Parse and apply filter conditions
      -- This is simplified; in production use proper JSON parsing
      CASE
        WHEN s.filter_dsl IS NOT NULL THEN true  -- Would apply DSL here
        ELSE true
      END
    )
) u
WHERE s.active = true;

CREATE UNIQUE INDEX idx_segment_cache_unique ON mailing_segment_cache(segment_id, user_id);
CREATE INDEX idx_segment_cache_tenant ON mailing_segment_cache(tenant_id, segment_id);

-- Function to refresh segment cache incrementally
CREATE OR REPLACE FUNCTION refresh_segment_cache(p_segment_id UUID DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  IF p_segment_id IS NOT NULL THEN
    -- Refresh specific segment
    DELETE FROM mailing_segment_cache WHERE segment_id = p_segment_id;

    INSERT INTO mailing_segment_cache
    SELECT
      p_segment_id,
      s.tenant_id,
      u.id,
      u.email,
      u.full_name,
      NOW()
    FROM mailing_segments s
    CROSS JOIN LATERAL (
      SELECT * FROM users
      WHERE tenant_id = s.tenant_id
        -- Apply segment filter here
    ) u
    WHERE s.id = p_segment_id AND s.active = true;
  ELSE
    -- Full refresh
    REFRESH MATERIALIZED VIEW CONCURRENTLY mailing_segment_cache;
  END IF;
END;
$$;

-- Automatic partition maintenance
CREATE OR REPLACE FUNCTION maintain_partitions()
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  v_date DATE;
BEGIN
  -- Create future partitions (3 months ahead)
  v_date := date_trunc('month', CURRENT_DATE);
  FOR i IN 1..3 LOOP
    PERFORM create_monthly_partition('analytics_events', v_date + (i || ' months')::INTERVAL);
  END LOOP;

  -- Drop old partitions (keep 12 months)
  FOR partition_rec IN
    SELECT tablename
    FROM pg_tables
    WHERE tablename LIKE 'analytics_events_%'
      AND tablename < 'analytics_events_' || to_char(CURRENT_DATE - INTERVAL '12 months', 'YYYY_MM')
  LOOP
    EXECUTE format('DROP TABLE IF EXISTS %I', partition_rec.tablename);
  END LOOP;
END;
$$;

-- Schedule incremental rollups (would be called by cron job)
CREATE OR REPLACE FUNCTION run_scheduled_rollups()
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  -- Run each rollup if not already running
  IF NOT EXISTS (
    SELECT 1 FROM rollup_watermarks
    WHERE rollup_name = 'funnel_hourly' AND status = 'running'
  ) THEN
    PERFORM incremental_funnel_rollup();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM rollup_watermarks
    WHERE rollup_name = 'cohort_daily' AND status = 'running'
  ) THEN
    PERFORM incremental_cohort_rollup();
  END IF;

  -- Maintain partitions weekly
  IF EXTRACT(DOW FROM CURRENT_DATE) = 1 THEN  -- Monday
    PERFORM maintain_partitions();
  END IF;
END;
$$;
-- Materialized Views for Performance Optimization

-- Analytics daily summary materialized view
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_analytics_daily AS
SELECT
  tenant_id,
  date_trunc('day', ts)::date AS day,
  COUNT(*) FILTER (WHERE event = 'page_view') AS page_views,
  COUNT(DISTINCT COALESCE(user_id::TEXT, user_key)) AS visitors,
  COUNT(DISTINCT session_id) AS sessions,
  COUNT(*) FILTER (WHERE event = 'bounce') * 100.0 /
    NULLIF(COUNT(*) FILTER (WHERE event = 'session_start'), 0) AS bounce_rate,
  AVG(CAST(meta->>'duration' AS INTEGER)) FILTER (WHERE event = 'session_end') AS avg_session_duration,
  COUNT(*) FILTER (WHERE event = 'conversion') AS conversions
FROM analytics_events
GROUP BY tenant_id, date_trunc('day', ts)::date;

-- UNIQUE index required for CONCURRENT refresh
CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_analytics_daily_unique
  ON mv_analytics_daily(tenant_id, day);

CREATE INDEX IF NOT EXISTS idx_mv_analytics_daily_tenant
  ON mv_analytics_daily(tenant_id, day DESC);

-- Analytics weekly summary
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_analytics_weekly AS
SELECT
  tenant_id,
  date_trunc('week', ts)::date AS week,
  COUNT(*) FILTER (WHERE event = 'page_view') AS page_views,
  COUNT(DISTINCT COALESCE(user_id::TEXT, user_key)) AS visitors,
  COUNT(DISTINCT session_id) AS sessions,
  COUNT(*) FILTER (WHERE event = 'conversion') AS conversions,
  AVG(CAST(meta->>'ltv' AS NUMERIC)) FILTER (WHERE event = 'purchase') AS avg_ltv
FROM analytics_events
GROUP BY tenant_id, date_trunc('week', ts)::date;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_analytics_weekly_unique
  ON mv_analytics_weekly(tenant_id, week);

-- Top content by tenant
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_top_content AS
SELECT
  tenant_id,
  date_trunc('day', ts)::date AS day,
  path,
  COUNT(*) AS views,
  COUNT(DISTINCT COALESCE(user_id::TEXT, user_key)) AS unique_viewers,
  AVG(CAST(meta->>'time_on_page' AS INTEGER)) AS avg_time_on_page
FROM analytics_events
WHERE event = 'page_view'
  AND path IS NOT NULL
GROUP BY tenant_id, date_trunc('day', ts)::date, path;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_top_content_unique
  ON mv_top_content(tenant_id, day, path);

CREATE INDEX IF NOT EXISTS idx_mv_top_content_views
  ON mv_top_content(tenant_id, day DESC, views DESC);

-- User engagement scores
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_user_engagement AS
SELECT
  tenant_id,
  COALESCE(user_id::TEXT, user_key) AS user_identifier,
  date_trunc('month', MIN(ts))::date AS first_seen_month,
  date_trunc('month', MAX(ts))::date AS last_seen_month,
  COUNT(DISTINCT date_trunc('day', ts)) AS active_days,
  COUNT(DISTINCT session_id) AS total_sessions,
  COUNT(*) FILTER (WHERE event = 'page_view') AS total_page_views,
  COUNT(*) FILTER (WHERE event = 'conversion') AS total_conversions,
  SUM(CAST(meta->>'ltv' AS NUMERIC)) FILTER (WHERE event = 'purchase') AS lifetime_value,
  CASE
    WHEN COUNT(DISTINCT date_trunc('month', ts)) >= 3 THEN 'loyal'
    WHEN COUNT(DISTINCT date_trunc('month', ts)) >= 2 THEN 'returning'
    ELSE 'new'
  END AS user_segment
FROM analytics_events
GROUP BY tenant_id, COALESCE(user_id::TEXT, user_key);

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_user_engagement_unique
  ON mv_user_engagement(tenant_id, user_identifier);

CREATE INDEX IF NOT EXISTS idx_mv_user_engagement_segment
  ON mv_user_engagement(tenant_id, user_segment);

-- Campaign performance view
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_campaign_performance AS
SELECT
  c.id AS campaign_id,
  c.tenant_id,
  c.name AS campaign_name,
  COUNT(DISTINCT q.id) AS emails_sent,
  COUNT(DISTINCT q.id) FILTER (WHERE q.opened_at IS NOT NULL) AS emails_opened,
  COUNT(DISTINCT q.id) FILTER (WHERE q.clicked_at IS NOT NULL) AS emails_clicked,
  COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'bounced') AS emails_bounced,
  COUNT(DISTINCT q.id) FILTER (WHERE q.status = 'complained') AS emails_complained,
  CASE
    WHEN COUNT(DISTINCT q.id) > 0 THEN
      COUNT(DISTINCT q.id) FILTER (WHERE q.opened_at IS NOT NULL) * 100.0 / COUNT(DISTINCT q.id)
    ELSE 0
  END AS open_rate,
  CASE
    WHEN COUNT(DISTINCT q.id) FILTER (WHERE q.opened_at IS NOT NULL) > 0 THEN
      COUNT(DISTINCT q.id) FILTER (WHERE q.clicked_at IS NOT NULL) * 100.0 /
      COUNT(DISTINCT q.id) FILTER (WHERE q.opened_at IS NOT NULL)
    ELSE 0
  END AS click_through_rate
FROM mailing_campaigns c
LEFT JOIN mailing_queue q ON q.campaign_id = c.id
GROUP BY c.id, c.tenant_id, c.name;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_campaign_performance_unique
  ON mv_campaign_performance(campaign_id);

CREATE INDEX IF NOT EXISTS idx_mv_campaign_performance_tenant
  ON mv_campaign_performance(tenant_id);

-- Function to refresh all materialized views
CREATE OR REPLACE FUNCTION refresh_all_materialized_views()
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_start TIMESTAMPTZ;
  v_duration_ms INTEGER;
BEGIN
  -- Refresh analytics daily (most important)
  v_start := clock_timestamp();
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_analytics_daily;
  v_duration_ms := EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start)::INTEGER;

  INSERT INTO automation_job_runs(
    job_id, status, started_at, finished_at, duration_ms, message
  )
  VALUES (
    '00000000-0000-0000-0000-000000000001'::UUID,
    'success',
    v_start,
    clock_timestamp(),
    v_duration_ms,
    'mv_analytics_daily refreshed'
  );

  -- Refresh weekly summary
  v_start := clock_timestamp();
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_analytics_weekly;
  v_duration_ms := EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start)::INTEGER;

  INSERT INTO automation_job_runs(
    job_id, status, started_at, finished_at, duration_ms, message
  )
  VALUES (
    '00000000-0000-0000-0000-000000000002'::UUID,
    'success',
    v_start,
    clock_timestamp(),
    v_duration_ms,
    'mv_analytics_weekly refreshed'
  );

  -- Refresh top content
  v_start := clock_timestamp();
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_top_content;

  -- Refresh user engagement
  v_start := clock_timestamp();
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_user_engagement;

  -- Refresh campaign performance
  v_start := clock_timestamp();
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_campaign_performance;

EXCEPTION WHEN OTHERS THEN
  INSERT INTO automation_job_runs(
    job_id, status, started_at, finished_at, message
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000'::UUID,
    'fail',
    v_start,
    clock_timestamp(),
    SQLERRM
  );
  RAISE;
END;
$$;

-- Function to selectively refresh materialized views
CREATE OR REPLACE FUNCTION refresh_materialized_view(p_view_name TEXT)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_start TIMESTAMPTZ;
  v_duration_ms INTEGER;
BEGIN
  v_start := clock_timestamp();

  CASE p_view_name
    WHEN 'mv_analytics_daily' THEN
      REFRESH MATERIALIZED VIEW CONCURRENTLY mv_analytics_daily;
    WHEN 'mv_analytics_weekly' THEN
      REFRESH MATERIALIZED VIEW CONCURRENTLY mv_analytics_weekly;
    WHEN 'mv_top_content' THEN
      REFRESH MATERIALIZED VIEW CONCURRENTLY mv_top_content;
    WHEN 'mv_user_engagement' THEN
      REFRESH MATERIALIZED VIEW CONCURRENTLY mv_user_engagement;
    WHEN 'mv_campaign_performance' THEN
      REFRESH MATERIALIZED VIEW CONCURRENTLY mv_campaign_performance;
    ELSE
      RAISE EXCEPTION 'Unknown materialized view: %', p_view_name;
  END CASE;

  v_duration_ms := EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start)::INTEGER;

  -- Log success
  RAISE NOTICE 'Refreshed % in %ms', p_view_name, v_duration_ms;

EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Failed to refresh %: %', p_view_name, SQLERRM;
  RAISE;
END;
$$;
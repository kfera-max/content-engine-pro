-- Automation Scheduler System

-- Supported job types (whitelist)
CREATE TABLE IF NOT EXISTS automation_job_types (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('tenant', 'platform')),
  min_interval_sec INTEGER NOT NULL DEFAULT 600,
  description TEXT,
  requires_admin BOOLEAN DEFAULT FALSE
);

INSERT INTO automation_job_types (key, name, scope, min_interval_sec, description, requires_admin) VALUES
  ('backup', 'Logical Backup', 'tenant', 3600, 'Export tenant data for backup', false),
  ('security_scan', 'Security Scan', 'platform', 3600, 'Run security vulnerability scan', true),
  ('mv_refresh', 'Materialized View Refresh', 'tenant', 300, 'Refresh analytics materialized views', false),
  ('rollup', 'Analytics Incremental Rollup', 'tenant', 300, 'Process analytics rollup', false),
  ('mailing_send', 'Mailing Dispatcher', 'tenant', 60, 'Process mailing queue', false),
  ('cache_warm', 'Cache Warming', 'tenant', 600, 'Pre-warm critical caches', false),
  ('partition_maint', 'Partition Maintenance', 'platform', 86400, 'Create/drop partitions', true),
  ('archive', 'Data Archival', 'platform', 86400, 'Archive old data', true)
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description;

-- Schedule definitions
CREATE TABLE IF NOT EXISTS automation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  type TEXT NOT NULL REFERENCES automation_job_types(key),
  enabled BOOLEAN NOT NULL DEFAULT true,
  cron TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  args JSONB DEFAULT '{}'::jsonb,
  next_run TIMESTAMPTZ,
  last_run TIMESTAMPTZ,
  last_status TEXT,
  failure_count INTEGER DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT valid_tenant_scope CHECK (
    (tenant_id IS NULL AND type IN (SELECT key FROM automation_job_types WHERE scope = 'platform')) OR
    (tenant_id IS NOT NULL AND type IN (SELECT key FROM automation_job_types WHERE scope = 'tenant'))
  )
);

CREATE INDEX idx_automation_jobs_next_run ON automation_jobs(enabled, next_run) WHERE enabled = true;
CREATE INDEX idx_automation_jobs_tenant ON automation_jobs(tenant_id) WHERE tenant_id IS NOT NULL;

-- Execution history
CREATE TABLE IF NOT EXISTS automation_job_runs (
  id BIGSERIAL PRIMARY KEY,
  job_id UUID REFERENCES automation_jobs(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('success', 'fail', 'skipped', 'running')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  duration_ms INTEGER,
  message TEXT,
  output JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_job_runs_job ON automation_job_runs(job_id, started_at DESC);
CREATE INDEX idx_job_runs_status ON automation_job_runs(status, started_at DESC);

-- RLS policies for tenant isolation
ALTER TABLE automation_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_job_runs ENABLE ROW LEVEL SECURITY;

-- Tenants can only see/edit their own jobs
CREATE POLICY jobs_tenant_isolation ON automation_jobs
  FOR ALL USING (
    tenant_id IS NULL OR
    tenant_id IN (
      SELECT tenant_id FROM tenant_users
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'owner')
    )
  );

CREATE POLICY jobs_tenant_write ON automation_jobs
  FOR INSERT WITH CHECK (
    tenant_id IS NOT NULL AND
    tenant_id IN (
      SELECT tenant_id FROM tenant_users
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'owner')
    )
  );

CREATE POLICY job_runs_read ON automation_job_runs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM automation_jobs j
      WHERE j.id = automation_job_runs.job_id
        AND (
          j.tenant_id IS NULL OR
          j.tenant_id IN (
            SELECT tenant_id FROM tenant_users
            WHERE user_id = auth.uid()
          )
        )
    )
  );

-- Function to calculate next run time
CREATE OR REPLACE FUNCTION calculate_next_run(
  p_cron TEXT,
  p_timezone TEXT DEFAULT 'UTC'
)
RETURNS TIMESTAMPTZ LANGUAGE plpgsql AS $$
DECLARE
  v_next TIMESTAMPTZ;
BEGIN
  -- This is a simplified version - in production, use proper cron parsing
  -- For now, handle common patterns
  CASE
    WHEN p_cron = '*/5 * * * *' THEN
      v_next := date_trunc('minute', NOW()) + INTERVAL '5 minutes';
    WHEN p_cron = '*/15 * * * *' THEN
      v_next := date_trunc('minute', NOW()) + INTERVAL '15 minutes';
    WHEN p_cron = '0 * * * *' THEN
      v_next := date_trunc('hour', NOW()) + INTERVAL '1 hour';
    WHEN p_cron = '0 0 * * *' THEN
      v_next := date_trunc('day', NOW() AT TIME ZONE p_timezone) + INTERVAL '1 day';
    WHEN p_cron = '0 2 * * 1' THEN
      v_next := date_trunc('week', NOW() AT TIME ZONE p_timezone) + INTERVAL '1 week' + INTERVAL '2 hours';
    ELSE
      v_next := NOW() + INTERVAL '1 hour'; -- Default fallback
  END CASE;

  RETURN v_next AT TIME ZONE p_timezone;
END;
$$;

-- Function to run due jobs
CREATE OR REPLACE FUNCTION run_due_jobs()
RETURNS TABLE(
  job_id UUID,
  job_type TEXT,
  tenant_id UUID
) LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  WITH due_jobs AS (
    UPDATE automation_jobs
    SET
      last_run = NOW(),
      next_run = calculate_next_run(cron, timezone)
    WHERE enabled = true
      AND (next_run IS NULL OR next_run <= NOW())
      AND (last_run IS NULL OR last_run < NOW() - INTERVAL '30 seconds') -- Prevent double runs
    RETURNING id, type, automation_jobs.tenant_id
  )
  SELECT * FROM due_jobs;
END;
$$;

-- Job execution metrics view
CREATE OR REPLACE VIEW automation_job_metrics AS
SELECT
  j.id,
  j.tenant_id,
  j.type,
  jt.name AS type_name,
  j.enabled,
  j.cron,
  j.timezone,
  j.next_run,
  j.last_run,
  j.last_status,
  j.failure_count,
  COUNT(r.id) AS total_runs,
  COUNT(r.id) FILTER (WHERE r.status = 'success') AS successful_runs,
  COUNT(r.id) FILTER (WHERE r.status = 'fail') AS failed_runs,
  AVG(r.duration_ms) FILTER (WHERE r.status = 'success') AS avg_duration_ms,
  MAX(r.finished_at) AS last_execution
FROM automation_jobs j
LEFT JOIN automation_job_types jt ON jt.key = j.type
LEFT JOIN automation_job_runs r ON r.job_id = j.id
GROUP BY j.id, j.tenant_id, j.type, jt.name, j.enabled, j.cron, j.timezone,
         j.next_run, j.last_run, j.last_status, j.failure_count;

-- Health check for automation system
CREATE OR REPLACE FUNCTION automation_health_check()
RETURNS TABLE(
  total_jobs INTEGER,
  enabled_jobs INTEGER,
  overdue_jobs INTEGER,
  failed_jobs_24h INTEGER,
  avg_execution_time_ms NUMERIC
) LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::INTEGER AS total_jobs,
    COUNT(*) FILTER (WHERE enabled)::INTEGER AS enabled_jobs,
    COUNT(*) FILTER (WHERE enabled AND next_run < NOW() - INTERVAL '5 minutes')::INTEGER AS overdue_jobs,
    (
      SELECT COUNT(*)::INTEGER
      FROM automation_job_runs
      WHERE status = 'fail'
        AND started_at > NOW() - INTERVAL '24 hours'
    ) AS failed_jobs_24h,
    (
      SELECT AVG(duration_ms)::NUMERIC(10,2)
      FROM automation_job_runs
      WHERE status = 'success'
        AND started_at > NOW() - INTERVAL '24 hours'
    ) AS avg_execution_time_ms
  FROM automation_jobs;
END;
$$;
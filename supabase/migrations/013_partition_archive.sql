-- Partition Archiving System

-- Function to list old partitions
CREATE OR REPLACE FUNCTION list_old_partitions(p_before DATE)
RETURNS TABLE(relname TEXT, partition_date DATE, row_count BIGINT)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.relname::TEXT,
    to_date(substring(c.relname FROM '\d{4}_\d{2}'), 'YYYY_MM')::DATE AS partition_date,
    c.reltuples::BIGINT AS row_count
  FROM pg_inherits i
  JOIN pg_class c ON c.oid = i.inhrelid
  JOIN pg_class p ON p.oid = i.inhparent
  WHERE p.relname = 'analytics_events'
    AND c.relname ~ '^analytics_events_\d{4}_\d{2}$'
    AND to_date(substring(c.relname FROM '\d{4}_\d{2}'), 'YYYY_MM') < p_before
  ORDER BY partition_date;
END;
$$;

-- Function to export partition data (for archiving)
CREATE OR REPLACE FUNCTION export_partition_data(
  p_partition_name TEXT,
  p_offset INTEGER DEFAULT 0,
  p_limit INTEGER DEFAULT 10000
)
RETURNS TABLE(
  id BIGINT,
  tenant_id UUID,
  user_id UUID,
  user_key TEXT,
  session_id TEXT,
  ts TIMESTAMPTZ,
  event TEXT,
  path TEXT,
  referrer TEXT,
  ua TEXT,
  ip TEXT,
  meta JSONB
)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY EXECUTE format(
    'SELECT id, tenant_id, user_id, user_key, session_id, ts, event, path, referrer, ua, ip, meta
     FROM %I
     ORDER BY ts, id
     OFFSET %s
     LIMIT %s',
    p_partition_name, p_offset, p_limit
  );
END;
$$;

-- Archive metadata tracking
CREATE TABLE IF NOT EXISTS partition_archives (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  partition_name TEXT NOT NULL,
  partition_date DATE NOT NULL,
  row_count BIGINT NOT NULL,
  archive_path TEXT,
  archive_size_bytes BIGINT,
  archived_at TIMESTAMPTZ DEFAULT NOW(),
  archived_by UUID REFERENCES auth.users(id),
  dropped BOOLEAN DEFAULT FALSE,
  dropped_at TIMESTAMPTZ,
  UNIQUE(partition_name)
);

CREATE INDEX idx_partition_archives_date ON partition_archives(partition_date);
CREATE INDEX idx_partition_archives_dropped ON partition_archives(dropped, partition_date);

-- Function to archive and drop old partition
CREATE OR REPLACE FUNCTION archive_and_drop_partition(
  p_partition_name TEXT,
  p_archive_path TEXT DEFAULT NULL
)
RETURNS BOOLEAN LANGUAGE plpgsql AS $$
DECLARE
  v_row_count BIGINT;
  v_partition_date DATE;
BEGIN
  -- Get partition info
  SELECT
    reltuples::BIGINT,
    to_date(substring(relname FROM '\d{4}_\d{2}'), 'YYYY_MM')
  INTO v_row_count, v_partition_date
  FROM pg_class
  WHERE relname = p_partition_name;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Partition % not found', p_partition_name;
  END IF;

  -- Record archive metadata
  INSERT INTO partition_archives(
    partition_name,
    partition_date,
    row_count,
    archive_path,
    archived_by
  )
  VALUES (
    p_partition_name,
    v_partition_date,
    v_row_count,
    p_archive_path,
    auth.uid()
  )
  ON CONFLICT (partition_name) DO UPDATE SET
    archive_path = EXCLUDED.archive_path,
    archived_at = NOW();

  -- Drop the partition table
  EXECUTE format('DROP TABLE IF EXISTS %I CASCADE', p_partition_name);

  -- Mark as dropped
  UPDATE partition_archives
  SET dropped = TRUE, dropped_at = NOW()
  WHERE partition_name = p_partition_name;

  RETURN TRUE;
END;
$$;

-- Function to get partition statistics
CREATE OR REPLACE FUNCTION get_partition_stats()
RETURNS TABLE(
  total_partitions INTEGER,
  oldest_partition DATE,
  newest_partition DATE,
  total_rows BIGINT,
  total_size_mb NUMERIC,
  archived_count INTEGER,
  dropped_count INTEGER
)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  WITH partition_info AS (
    SELECT
      c.relname,
      to_date(substring(c.relname FROM '\d{4}_\d{2}'), 'YYYY_MM') AS partition_date,
      c.reltuples::BIGINT AS row_count,
      pg_total_relation_size(c.oid) / 1024.0 / 1024.0 AS size_mb
    FROM pg_inherits i
    JOIN pg_class c ON c.oid = i.inhrelid
    JOIN pg_class p ON p.oid = i.inhparent
    WHERE p.relname = 'analytics_events'
      AND c.relname ~ '^analytics_events_\d{4}_\d{2}$'
  )
  SELECT
    COUNT(*)::INTEGER AS total_partitions,
    MIN(partition_date) AS oldest_partition,
    MAX(partition_date) AS newest_partition,
    SUM(row_count)::BIGINT AS total_rows,
    SUM(size_mb)::NUMERIC(10,2) AS total_size_mb,
    (SELECT COUNT(*) FROM partition_archives WHERE archived_at IS NOT NULL)::INTEGER AS archived_count,
    (SELECT COUNT(*) FROM partition_archives WHERE dropped = TRUE)::INTEGER AS dropped_count
  FROM partition_info;
END;
$$;

-- Archive policy configuration
CREATE TABLE IF NOT EXISTS archive_policies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  policy_type TEXT NOT NULL CHECK (policy_type IN ('retention', 'archive', 'delete')),
  retention_days INTEGER NOT NULL DEFAULT 180,
  archive_to_storage BOOLEAN DEFAULT TRUE,
  compress_archives BOOLEAN DEFAULT TRUE,
  enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tenant_id)
);

-- Default global policy
INSERT INTO archive_policies(
  tenant_id,
  policy_type,
  retention_days,
  archive_to_storage,
  compress_archives
)
VALUES (
  NULL, -- Global policy
  'archive',
  180,
  TRUE,
  TRUE
)
ON CONFLICT DO NOTHING;
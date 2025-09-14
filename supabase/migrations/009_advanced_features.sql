-- Advanced Features: Path Analysis, Permission Matrix, 2-Person Approval

-- Path Analysis with Sankey visualization support
CREATE TABLE IF NOT EXISTS analytics_user_paths (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  session_id TEXT NOT NULL,
  user_id UUID,
  user_key TEXT,
  path_sequence TEXT[], -- Array of events in order
  path_string TEXT, -- Concatenated path for indexing
  duration_seconds INTEGER,
  conversion BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_paths_tenant ON analytics_user_paths(tenant_id, created_at DESC);
CREATE INDEX idx_user_paths_string ON analytics_user_paths(path_string);

-- Permission change requests with 2-person approval
CREATE TABLE IF NOT EXISTS permission_change_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  requested_by UUID NOT NULL REFERENCES auth.users(id),
  request_type TEXT NOT NULL CHECK (request_type IN ('grant', 'revoke')),
  target_user_id UUID NOT NULL REFERENCES auth.users(id),
  module_key TEXT NOT NULL,
  role TEXT NOT NULL,
  justification TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'expired')),
  approved_by UUID REFERENCES auth.users(id),
  approval_notes TEXT,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '7 days',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_permission_requests_tenant ON permission_change_requests(tenant_id, status);
CREATE INDEX idx_permission_requests_expiry ON permission_change_requests(expires_at) WHERE status = 'pending';

-- Permission matrix for visualization
CREATE OR REPLACE VIEW permission_matrix AS
SELECT
  t.id AS tenant_id,
  t.name AS tenant_name,
  u.id AS user_id,
  u.email AS user_email,
  u.full_name AS user_name,
  m.module_key,
  m.module_name,
  array_agg(DISTINCT r.role ORDER BY r.role) AS roles,
  max(r.granted_at) AS last_modified
FROM tenants t
CROSS JOIN auth.users u
CROSS JOIN (
  VALUES
    ('board', 'Board Management'),
    ('mailing', 'Mailing System'),
    ('analytics', 'Analytics Platform'),
    ('marketplace', 'Marketplace')
) AS m(module_key, module_name)
LEFT JOIN tenant_user_module_roles r ON (
  r.tenant_id = t.id AND
  r.user_id = u.id AND
  r.module_key = m.module_key
)
WHERE EXISTS (
  SELECT 1 FROM tenant_users tu
  WHERE tu.tenant_id = t.id AND tu.user_id = u.id
)
GROUP BY t.id, t.name, u.id, u.email, u.full_name, m.module_key, m.module_name;

-- Function to analyze user paths
CREATE OR REPLACE FUNCTION analyze_user_paths(
  p_tenant UUID,
  p_from TIMESTAMPTZ,
  p_to TIMESTAMPTZ,
  p_min_length INTEGER DEFAULT 2,
  p_max_length INTEGER DEFAULT 10
)
RETURNS TABLE(
  path_pattern TEXT,
  occurrences INTEGER,
  unique_users INTEGER,
  avg_duration_seconds NUMERIC,
  conversion_rate NUMERIC
) LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  WITH path_data AS (
    SELECT
      array_to_string(path_sequence[1:least(array_length(path_sequence, 1), p_max_length)], ' → ') AS path,
      COUNT(*) AS count_paths,
      COUNT(DISTINCT COALESCE(user_id::TEXT, user_key)) AS count_users,
      AVG(duration_seconds) AS avg_duration,
      AVG(CASE WHEN conversion THEN 1 ELSE 0 END) * 100 AS conv_rate
    FROM analytics_user_paths
    WHERE tenant_id = p_tenant
      AND created_at BETWEEN p_from AND p_to
      AND array_length(path_sequence, 1) >= p_min_length
    GROUP BY path
    HAVING COUNT(*) > 5  -- Minimum threshold for significance
  )
  SELECT
    path AS path_pattern,
    count_paths::INTEGER AS occurrences,
    count_users::INTEGER AS unique_users,
    ROUND(avg_duration::NUMERIC, 2) AS avg_duration_seconds,
    ROUND(conv_rate::NUMERIC, 2) AS conversion_rate
  FROM path_data
  ORDER BY count_paths DESC
  LIMIT 100;
END;
$$;

-- Function to request permission change (with 2-person approval)
CREATE OR REPLACE FUNCTION request_permission_change(
  p_tenant UUID,
  p_requester UUID,
  p_type TEXT,
  p_target_user UUID,
  p_module TEXT,
  p_role TEXT,
  p_justification TEXT
)
RETURNS UUID LANGUAGE plpgsql AS $$
DECLARE
  v_request_id UUID;
  v_is_admin BOOLEAN;
BEGIN
  -- Check if requester is tenant admin or has manager role in the module
  SELECT EXISTS(
    SELECT 1 FROM tenant_users
    WHERE tenant_id = p_tenant
      AND user_id = p_requester
      AND role = 'admin'
  ) OR EXISTS(
    SELECT 1 FROM tenant_user_module_roles
    WHERE tenant_id = p_tenant
      AND user_id = p_requester
      AND module_key = p_module
      AND role = 'manager'
  ) INTO v_is_admin;

  IF NOT v_is_admin THEN
    RAISE EXCEPTION 'Only admins or module managers can request permission changes';
  END IF;

  -- Create the request
  INSERT INTO permission_change_requests(
    tenant_id, requested_by, request_type, target_user_id,
    module_key, role, justification
  )
  VALUES (
    p_tenant, p_requester, p_type, p_target_user,
    p_module, p_role, p_justification
  )
  RETURNING id INTO v_request_id;

  RETURN v_request_id;
END;
$$;

-- Function to approve permission change (2-person rule)
CREATE OR REPLACE FUNCTION approve_permission_change(
  p_request_id UUID,
  p_approver UUID,
  p_notes TEXT DEFAULT NULL
)
RETURNS BOOLEAN LANGUAGE plpgsql AS $$
DECLARE
  v_request RECORD;
  v_is_authorized BOOLEAN;
BEGIN
  -- Get request details
  SELECT * INTO v_request
  FROM permission_change_requests
  WHERE id = p_request_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found or already processed';
  END IF;

  -- Check if expired
  IF v_request.expires_at < NOW() THEN
    UPDATE permission_change_requests
    SET status = 'expired', updated_at = NOW()
    WHERE id = p_request_id;
    RAISE EXCEPTION 'Request has expired';
  END IF;

  -- Verify approver is different from requester (2-person rule)
  IF v_request.requested_by = p_approver THEN
    RAISE EXCEPTION 'Cannot self-approve permission changes';
  END IF;

  -- Check if approver is authorized
  SELECT EXISTS(
    SELECT 1 FROM tenant_users
    WHERE tenant_id = v_request.tenant_id
      AND user_id = p_approver
      AND role = 'admin'
  ) OR EXISTS(
    SELECT 1 FROM tenant_user_module_roles
    WHERE tenant_id = v_request.tenant_id
      AND user_id = p_approver
      AND module_key = v_request.module_key
      AND role = 'manager'
  ) INTO v_is_authorized;

  IF NOT v_is_authorized THEN
    RAISE EXCEPTION 'Not authorized to approve this request';
  END IF;

  -- Update request status
  UPDATE permission_change_requests
  SET
    status = 'approved',
    approved_by = p_approver,
    approval_notes = p_notes,
    updated_at = NOW()
  WHERE id = p_request_id;

  -- Execute the permission change
  IF v_request.request_type = 'grant' THEN
    INSERT INTO tenant_user_module_roles(
      tenant_id, user_id, module_key, role
    )
    VALUES (
      v_request.tenant_id, v_request.target_user_id,
      v_request.module_key, v_request.role
    )
    ON CONFLICT (tenant_id, user_id, module_key, role) DO NOTHING;
  ELSE  -- revoke
    DELETE FROM tenant_user_module_roles
    WHERE tenant_id = v_request.tenant_id
      AND user_id = v_request.target_user_id
      AND module_key = v_request.module_key
      AND role = v_request.role;
  END IF;

  -- Log the approval
  INSERT INTO audit_logs(
    tenant_id, performed_by_user_id, action_type, action_category,
    resource_type, resource_id, status, metadata
  )
  VALUES (
    v_request.tenant_id, p_approver, 'permission.approved', 'security',
    'permission_request', p_request_id::TEXT, 'success',
    jsonb_build_object(
      'request_type', v_request.request_type,
      'target_user', v_request.target_user_id,
      'module', v_request.module_key,
      'role', v_request.role,
      'requester', v_request.requested_by,
      'approval_notes', p_notes
    )
  );

  RETURN true;
END;
$$;

-- Function to build path sequences from events
CREATE OR REPLACE FUNCTION build_path_sequences(
  p_tenant UUID,
  p_from TIMESTAMPTZ,
  p_to TIMESTAMPTZ
)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  -- Clear existing paths for the period
  DELETE FROM analytics_user_paths
  WHERE tenant_id = p_tenant
    AND created_at BETWEEN p_from AND p_to;

  -- Build new path sequences
  INSERT INTO analytics_user_paths(
    tenant_id, session_id, user_id, user_key,
    path_sequence, path_string, duration_seconds, conversion, created_at
  )
  WITH session_events AS (
    SELECT
      tenant_id,
      session_id,
      user_id,
      user_key,
      array_agg(event ORDER BY ts) AS events,
      array_agg(ts ORDER BY ts) AS timestamps,
      MIN(ts) AS session_start,
      MAX(ts) AS session_end,
      bool_or(event IN ('purchase', 'subscribe', 'upgrade')) AS has_conversion
    FROM analytics_events
    WHERE tenant_id = p_tenant
      AND ts BETWEEN p_from AND p_to
      AND session_id IS NOT NULL
    GROUP BY tenant_id, session_id, user_id, user_key
  )
  SELECT
    tenant_id,
    session_id,
    user_id,
    user_key,
    events AS path_sequence,
    array_to_string(events, ' → ') AS path_string,
    EXTRACT(EPOCH FROM (session_end - session_start))::INTEGER AS duration_seconds,
    has_conversion AS conversion,
    session_start AS created_at
  FROM session_events
  WHERE array_length(events, 1) >= 2;  -- Minimum 2 events for a path
END;
$$;

-- Sankey diagram data for path visualization
CREATE OR REPLACE FUNCTION get_sankey_data(
  p_tenant UUID,
  p_from TIMESTAMPTZ,
  p_to TIMESTAMPTZ,
  p_max_depth INTEGER DEFAULT 5
)
RETURNS TABLE(
  source TEXT,
  target TEXT,
  value INTEGER
) LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  WITH path_transitions AS (
    SELECT
      path_sequence[i] AS source_event,
      path_sequence[i + 1] AS target_event,
      COUNT(*) AS transition_count
    FROM analytics_user_paths,
         generate_series(1, array_length(path_sequence, 1) - 1) AS i
    WHERE tenant_id = p_tenant
      AND created_at BETWEEN p_from AND p_to
      AND i <= p_max_depth
    GROUP BY source_event, target_event
    HAVING COUNT(*) > 10  -- Minimum threshold
  )
  SELECT
    source_event AS source,
    target_event AS target,
    transition_count::INTEGER AS value
  FROM path_transitions
  ORDER BY transition_count DESC
  LIMIT 200;
END;
$$;
-- Tenant invitations and enhanced RBAC

-- 1. Tenant invitations table
CREATE TABLE IF NOT EXISTS tenant_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL REFERENCES roles(key),
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted BOOLEAN DEFAULT false,
  accepted_at TIMESTAMPTZ,
  accepted_by UUID,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- 2. Add index for token lookups
CREATE INDEX idx_tenant_invites_token ON tenant_invites(token) WHERE NOT accepted;
CREATE INDEX idx_tenant_invites_email ON tenant_invites(email) WHERE NOT accepted;
CREATE INDEX idx_tenant_invites_tenant ON tenant_invites(tenant_id);

-- 3. Enable RLS
ALTER TABLE tenant_invites ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies for invites
CREATE POLICY "invite_read_owner_admin" ON tenant_invites
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.tenant_id = tenant_invites.tenant_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "invite_insert_owner_admin" ON tenant_invites
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.tenant_id = tenant_invites.tenant_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    ) AND created_by = auth.uid()
  );

CREATE POLICY "invite_update_owner_admin" ON tenant_invites
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.tenant_id = tenant_invites.tenant_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

-- 5. Update tenant_members to add viewer role
ALTER TABLE tenant_members DROP CONSTRAINT IF EXISTS tenant_members_role_check;
ALTER TABLE tenant_members ADD CONSTRAINT tenant_members_role_check
  CHECK (role IN ('owner', 'admin', 'member', 'viewer'));

-- 6. Add invited_by column to tenant_members
ALTER TABLE tenant_members ADD COLUMN IF NOT EXISTS invited_by UUID;
ALTER TABLE tenant_members ADD COLUMN IF NOT EXISTS invite_id UUID REFERENCES tenant_invites(id);

-- 7. Function to generate invite token
CREATE OR REPLACE FUNCTION generate_invite_token()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'abcdefghijklmnopqrstuvwxyz0123456789';
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..40 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- 8. Function to create tenant invitation
CREATE OR REPLACE FUNCTION create_tenant_invitation(
  p_tenant_id UUID,
  p_email TEXT,
  p_role TEXT,
  p_expires_days INTEGER DEFAULT 7
)
RETURNS TABLE(
  invite_id UUID,
  token TEXT,
  expires_at TIMESTAMPTZ
) AS $$
DECLARE
  v_invite_id UUID;
  v_token TEXT;
  v_expires_at TIMESTAMPTZ;
BEGIN
  -- Verify caller has permission
  IF NOT EXISTS (
    SELECT 1 FROM tenant_members
    WHERE tenant_id = p_tenant_id
    AND user_id = auth.uid()
    AND role IN ('owner', 'admin')
  ) THEN
    RAISE EXCEPTION 'Insufficient permissions to create invitation';
  END IF;

  -- Check if user is already a member
  IF EXISTS (
    SELECT 1 FROM tenant_members tm
    JOIN auth.users u ON tm.user_id = u.id
    WHERE tm.tenant_id = p_tenant_id
    AND u.email = p_email
  ) THEN
    RAISE EXCEPTION 'User is already a member of this tenant';
  END IF;

  -- Generate unique token
  v_token := generate_invite_token();
  v_expires_at := NOW() + (p_expires_days || ' days')::INTERVAL;

  -- Create invitation
  INSERT INTO tenant_invites (
    tenant_id,
    email,
    role,
    token,
    expires_at,
    created_by
  ) VALUES (
    p_tenant_id,
    p_email,
    p_role,
    v_token,
    v_expires_at,
    auth.uid()
  ) RETURNING id INTO v_invite_id;

  RETURN QUERY
  SELECT v_invite_id, v_token, v_expires_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Function to accept invitation
CREATE OR REPLACE FUNCTION accept_tenant_invitation(p_token TEXT)
RETURNS TABLE(
  success BOOLEAN,
  tenant_id UUID,
  role TEXT
) AS $$
DECLARE
  v_invite RECORD;
  v_user_id UUID;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User not authenticated';
  END IF;

  -- Find invitation
  SELECT * INTO v_invite
  FROM tenant_invites
  WHERE token = p_token
  AND NOT accepted
  AND expires_at > NOW()
  LIMIT 1;

  IF v_invite IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired invitation';
  END IF;

  -- Check if email matches (optional - remove for open invitations)
  IF v_invite.email IS NOT NULL AND v_invite.email != '' THEN
    IF NOT EXISTS (
      SELECT 1 FROM auth.users
      WHERE id = v_user_id
      AND email = v_invite.email
    ) THEN
      RAISE EXCEPTION 'Invitation is for a different email address';
    END IF;
  END IF;

  -- Add user to tenant
  INSERT INTO tenant_members (
    tenant_id,
    user_id,
    role,
    invited_by,
    invite_id
  ) VALUES (
    v_invite.tenant_id,
    v_user_id,
    v_invite.role,
    v_invite.created_by,
    v_invite.id
  )
  ON CONFLICT (tenant_id, user_id) DO UPDATE
  SET role = EXCLUDED.role,
      invited_by = EXCLUDED.invited_by,
      invite_id = EXCLUDED.invite_id;

  -- Mark invitation as accepted
  UPDATE tenant_invites
  SET accepted = true,
      accepted_at = NOW(),
      accepted_by = v_user_id
  WHERE id = v_invite.id;

  -- Initialize modules for new member (if needed)
  -- This is handled by tenant-level module settings

  RETURN QUERY
  SELECT true, v_invite.tenant_id, v_invite.role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. View for pending invitations
CREATE OR REPLACE VIEW pending_invitations AS
SELECT
  ti.*,
  t.name AS tenant_name,
  t.slug AS tenant_slug
FROM tenant_invites ti
JOIN tenants t ON ti.tenant_id = t.id
WHERE NOT ti.accepted
AND ti.expires_at > NOW();

-- 11. Function to revoke invitation
CREATE OR REPLACE FUNCTION revoke_tenant_invitation(p_invite_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  -- Verify caller has permission
  IF NOT EXISTS (
    SELECT 1 FROM tenant_invites ti
    JOIN tenant_members tm ON ti.tenant_id = tm.tenant_id
    WHERE ti.id = p_invite_id
    AND tm.user_id = auth.uid()
    AND tm.role IN ('owner', 'admin')
  ) THEN
    RAISE EXCEPTION 'Insufficient permissions to revoke invitation';
  END IF;

  -- Delete invitation
  DELETE FROM tenant_invites
  WHERE id = p_invite_id
  AND NOT accepted;

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Grant permissions
GRANT ALL ON tenant_invites TO authenticated;
GRANT SELECT ON pending_invitations TO authenticated;
GRANT EXECUTE ON FUNCTION generate_invite_token TO authenticated;
GRANT EXECUTE ON FUNCTION create_tenant_invitation TO authenticated;
GRANT EXECUTE ON FUNCTION accept_tenant_invitation TO authenticated;
GRANT EXECUTE ON FUNCTION revoke_tenant_invitation TO authenticated;
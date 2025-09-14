-- Module-level RBAC Extension: Fine-grained permissions per module

-- Module-role catalog
CREATE TABLE IF NOT EXISTS module_roles (
  module_key TEXT NOT NULL,                 -- 'board','mailing','analytics'
  role TEXT NOT NULL,                       -- 'chair','secretary','member','viewer','manager','analyst'
  PRIMARY KEY (module_key, role)
);

-- Insert default module roles
INSERT INTO module_roles(module_key, role) VALUES
  ('board', 'chair'),
  ('board', 'secretary'),
  ('board', 'member'),
  ('mailing', 'manager'),
  ('mailing', 'viewer'),
  ('analytics', 'analyst'),
  ('analytics', 'viewer')
ON CONFLICT DO NOTHING;

-- Tenant users module-specific roles
CREATE TABLE IF NOT EXISTS tenant_user_module_roles (
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  module_key TEXT NOT NULL,
  role TEXT NOT NULL,
  granted_at TIMESTAMPTZ DEFAULT NOW(),
  granted_by UUID REFERENCES auth.users(id),
  PRIMARY KEY (tenant_id, user_id, module_key, role),
  FOREIGN KEY (module_key, role) REFERENCES module_roles(module_key, role) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- Enable RLS
ALTER TABLE tenant_user_module_roles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own module roles
CREATE POLICY "tumr_view_own" ON tenant_user_module_roles
  FOR SELECT USING (auth.uid() = user_id);

-- Policy: Tenant owners/admins can manage module roles
CREATE POLICY "tumr_manage" ON tenant_user_module_roles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.tenant_id = tenant_user_module_roles.tenant_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

-- Board meeting-specific roles
CREATE TABLE IF NOT EXISTS board_meeting_roles (
  meeting_id UUID NOT NULL,
  user_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('chair', 'secretary')),
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  assigned_by UUID REFERENCES auth.users(id),
  PRIMARY KEY (meeting_id, user_id, role)
);

-- Create board_meetings table if not exists
CREATE TABLE IF NOT EXISTS board_meetings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  title TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  location TEXT,
  agenda JSONB,
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Board minutes
CREATE TABLE IF NOT EXISTS board_minutes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  meeting_id UUID NOT NULL REFERENCES board_meetings(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  approved BOOLEAN DEFAULT FALSE,
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(meeting_id)
);

ALTER TABLE board_meeting_roles ADD CONSTRAINT fk_meeting
  FOREIGN KEY (meeting_id) REFERENCES board_meetings(id) ON DELETE CASCADE;

ALTER TABLE board_meeting_roles ENABLE ROW LEVEL SECURITY;

-- Policy: View meeting roles if member of tenant
CREATE POLICY "bmr_view" ON board_meeting_roles
  FOR SELECT USING (
    EXISTS(
      SELECT 1 FROM board_meetings m
      JOIN tenant_members tm ON tm.tenant_id = m.tenant_id AND tm.user_id = auth.uid()
      WHERE m.id = board_meeting_roles.meeting_id
    )
  );

-- Policy: Manage meeting roles if chair or admin
CREATE POLICY "bmr_manage" ON board_meeting_roles
  FOR ALL USING (
    EXISTS(
      SELECT 1 FROM board_meetings m
      JOIN tenant_members tm ON tm.tenant_id = m.tenant_id AND tm.user_id = auth.uid()
      WHERE m.id = board_meeting_roles.meeting_id
      AND (tm.role IN ('owner', 'admin') OR
           EXISTS(SELECT 1 FROM board_meeting_roles bmr2
                  WHERE bmr2.meeting_id = m.id
                  AND bmr2.user_id = auth.uid()
                  AND bmr2.role = 'chair'))
    )
  );

-- Helper function to check module permissions
CREATE OR REPLACE FUNCTION check_module_permission(
  p_user_id UUID,
  p_tenant_id UUID,
  p_module_key TEXT,
  p_required_roles TEXT[]
) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM tenant_user_module_roles
    WHERE tenant_id = p_tenant_id
    AND user_id = p_user_id
    AND module_key = p_module_key
    AND role = ANY(p_required_roles)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check board meeting permissions
CREATE OR REPLACE FUNCTION check_board_permission(
  p_user_id UUID,
  p_meeting_id UUID,
  p_required_roles TEXT[]
) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM board_meeting_roles
    WHERE meeting_id = p_meeting_id
    AND user_id = p_user_id
    AND role = ANY(p_required_roles)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Indexes for performance
CREATE INDEX idx_tumr_tenant_user ON tenant_user_module_roles(tenant_id, user_id);
CREATE INDEX idx_tumr_module ON tenant_user_module_roles(module_key, role);
CREATE INDEX idx_bmr_meeting ON board_meeting_roles(meeting_id);
CREATE INDEX idx_bmr_user ON board_meeting_roles(user_id);
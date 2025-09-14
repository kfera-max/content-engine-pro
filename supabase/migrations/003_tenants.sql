-- Multi-tenant infrastructure with RBAC

-- 1. Tenants table
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  logo_url TEXT,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tenant members with roles
CREATE TABLE IF NOT EXISTS tenant_members (
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL, -- references auth.users.id
  role TEXT NOT NULL CHECK (role IN ('owner','admin','member','viewer')) DEFAULT 'member',
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  invited_by UUID,
  PRIMARY KEY(tenant_id, user_id)
);

-- 3. Update existing tenant_modules to ensure proper foreign key
ALTER TABLE tenant_modules
  ADD CONSTRAINT tenant_modules_tenant_fk
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
  ON UPDATE CASCADE;

-- 4. Roles definition table
CREATE TABLE IF NOT EXISTS roles (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  permissions JSONB DEFAULT '[]'
);

INSERT INTO roles(key, name, description) VALUES
  ('owner', 'Owner', 'Full access to all tenant resources'),
  ('admin', 'Admin', 'Can manage modules, users, and settings'),
  ('member', 'Member', 'Can use enabled modules and features'),
  ('viewer', 'Viewer', 'Read-only access to tenant resources')
ON CONFLICT (key) DO NOTHING;

-- 5. Enable RLS
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_members ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies for tenants
CREATE POLICY "tenants_read_my" ON tenants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.tenant_id = tenants.id
      AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "tenants_insert_authenticated" ON tenants
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "tenants_update_owner_admin" ON tenants
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.tenant_id = tenants.id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

-- 7. RLS Policies for tenant_members
CREATE POLICY "tmembers_read_my" ON tenant_members
  FOR SELECT USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM tenant_members tm2
      WHERE tm2.tenant_id = tenant_members.tenant_id
      AND tm2.user_id = auth.uid()
    )
  );

CREATE POLICY "tmembers_insert_owner_admin" ON tenant_members
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.tenant_id = tenant_members.tenant_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "tmembers_update_owner_admin" ON tenant_members
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.tenant_id = tenant_members.tenant_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

-- 8. Update RLS for tenant_modules
CREATE POLICY "tmods_select_my" ON tenant_modules
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.tenant_id = tenant_modules.tenant_id
      AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "tmods_modify_admin" ON tenant_modules
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      WHERE tm.tenant_id = tenant_modules.tenant_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('owner', 'admin')
    )
  );

-- 9. Function to create default tenant for new user
CREATE OR REPLACE FUNCTION create_default_tenant_for_user()
RETURNS TRIGGER AS $$
DECLARE
  new_tenant_id UUID;
BEGIN
  -- Create a default tenant for the new user
  INSERT INTO tenants (name, slug)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    LOWER(REPLACE(COALESCE(NEW.raw_user_meta_data->>'name', SPLIT_PART(NEW.email, '@', 1)), ' ', '-'))
  )
  RETURNING id INTO new_tenant_id;

  -- Make the user owner of the tenant
  INSERT INTO tenant_members (tenant_id, user_id, role)
  VALUES (new_tenant_id, NEW.id, 'owner');

  -- Initialize default modules for the tenant
  PERFORM initialize_tenant_modules(new_tenant_id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. Trigger to create tenant on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_default_tenant_for_user();

-- 11. View for easy tenant access
CREATE OR REPLACE VIEW my_tenants AS
SELECT
  t.*,
  tm.role,
  tm.joined_at
FROM tenants t
JOIN tenant_members tm ON t.id = tm.tenant_id
WHERE tm.user_id = auth.uid();

-- 12. Function to switch active tenant (store in user metadata)
CREATE OR REPLACE FUNCTION set_active_tenant(p_tenant_id UUID)
RETURNS VOID AS $$
BEGIN
  -- Verify user has access to this tenant
  IF NOT EXISTS (
    SELECT 1 FROM tenant_members
    WHERE tenant_id = p_tenant_id
    AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Access denied to tenant';
  END IF;

  -- Update user metadata with active tenant
  UPDATE auth.users
  SET raw_user_meta_data = raw_user_meta_data || jsonb_build_object('active_tenant_id', p_tenant_id)
  WHERE id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 13. Grant permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON tenants TO authenticated;
GRANT ALL ON tenant_members TO authenticated;
GRANT SELECT ON roles TO anon, authenticated;
GRANT SELECT ON my_tenants TO authenticated;
GRANT EXECUTE ON FUNCTION set_active_tenant TO authenticated;
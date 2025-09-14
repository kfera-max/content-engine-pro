-- Module Management System for Content Engine Pro
-- Run this in Supabase SQL Editor

-- 1. Create modules table (catalog of all available modules)
CREATE TABLE IF NOT EXISTS modules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  key VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL,
  icon VARCHAR(10),
  version VARCHAR(20) DEFAULT '1.0.0',
  min_platform_version VARCHAR(20),
  dependencies UUID[] DEFAULT '{}',
  required_permissions TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create tenant_modules table (module states per tenant)
CREATE TABLE IF NOT EXISTS tenant_modules (
  tenant_id UUID NOT NULL,
  module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'installed'
    CHECK (status IN ('installed', 'enabled', 'disabled', 'uninstalled')),
  visible BOOLEAN DEFAULT true,
  config JSONB DEFAULT '{}',
  features TEXT[] DEFAULT '{}',
  license_tier VARCHAR(20) DEFAULT 'free'
    CHECK (license_tier IN ('free', 'basic', 'pro', 'enterprise')),
  installed_at TIMESTAMPTZ DEFAULT NOW(),
  disabled_at TIMESTAMPTZ,
  disabled_reason TEXT,
  uninstalled_at TIMESTAMPTZ,
  retention_until TIMESTAMPTZ,
  data_retention_policy VARCHAR(20) DEFAULT 'keep'
    CHECK (data_retention_policy IN ('keep', 'archive', 'delete')),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (tenant_id, module_id)
);

-- 3. Create module audit log table
CREATE TABLE IF NOT EXISTS module_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  module_id UUID REFERENCES modules(id),
  action VARCHAR(50) NOT NULL,
  reason TEXT,
  performed_by TEXT NOT NULL,
  performed_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- 4. Create indexes for performance
CREATE INDEX idx_tenant_modules_tenant_id ON tenant_modules(tenant_id);
CREATE INDEX idx_tenant_modules_status ON tenant_modules(status);
CREATE INDEX idx_tenant_modules_visible ON tenant_modules(visible);
CREATE INDEX idx_module_audit_log_tenant_id ON module_audit_log(tenant_id);
CREATE INDEX idx_module_audit_log_performed_at ON module_audit_log(performed_at);

-- 5. Create view for easy capability queries
CREATE OR REPLACE VIEW tenant_module_capabilities AS
SELECT
  tm.tenant_id,
  m.key AS module_key,
  m.name AS module_name,
  m.category AS module_category,
  m.icon AS module_icon,
  m.description AS module_description,
  tm.status,
  tm.visible,
  tm.config,
  tm.features,
  tm.license_tier,
  tm.installed_at,
  tm.disabled_at,
  tm.disabled_reason,
  tm.uninstalled_at
FROM tenant_modules tm
JOIN modules m ON tm.module_id = m.id;

-- 6. Insert default modules
INSERT INTO modules (key, name, description, category, icon, dependencies, required_permissions) VALUES
  ('contentEngine', 'Content Engine', 'AI-powered content generation and optimization', 'content', '📝', '{}', ARRAY['content:write', 'ai:generate']),
  ('aiConsultant', 'AI Business Consultant', 'Strategic business consulting with document analysis', 'ai', '🤖', '{}', ARRAY['documents:read', 'ai:analyze']),
  ('youtubeAnalyzer', 'YouTube Analyzer', 'YouTube content analysis and optimization', 'analytics', '📺', '{}', ARRAY['youtube:api', 'analytics:read']),
  ('viralShorts', 'Viral Shorts Generator', 'Create viral short-form content', 'social', '🎬', '{}', ARRAY['content:write', 'media:generate'])
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  updated_at = NOW();

-- 7. Update dependencies (using module keys)
UPDATE modules SET dependencies = (
  SELECT ARRAY[id] FROM modules WHERE key = 'contentEngine'
) WHERE key = 'aiConsultant';

UPDATE modules SET dependencies = (
  SELECT ARRAY[id] FROM modules WHERE key = 'contentEngine'
) WHERE key = 'viralShorts';

-- 8. Enable Row Level Security (RLS)
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE module_audit_log ENABLE ROW LEVEL SECURITY;

-- 9. Create RLS policies

-- Modules table: Everyone can read the catalog
CREATE POLICY "modules_read_all" ON modules
  FOR SELECT USING (true);

-- Tenant modules: Tenants can only see their own modules
CREATE POLICY "tenant_modules_select_own" ON tenant_modules
  FOR SELECT USING (
    tenant_id = COALESCE(
      (auth.jwt() ->> 'tenant_id')::UUID,
      auth.uid()
    )
  );

-- Tenant modules: Only admins can modify
CREATE POLICY "tenant_modules_modify_admin" ON tenant_modules
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin' OR
    auth.jwt() ->> 'user_metadata' ->> 'role' = 'admin'
  );

-- Audit log: Only admins can read
CREATE POLICY "audit_log_admin_only" ON module_audit_log
  FOR SELECT USING (
    auth.jwt() ->> 'role' = 'admin' OR
    auth.jwt() ->> 'user_metadata' ->> 'role' = 'admin'
  );

-- 10. Create function to initialize tenant modules
CREATE OR REPLACE FUNCTION initialize_tenant_modules(p_tenant_id UUID)
RETURNS void AS $$
BEGIN
  -- Insert default module states for new tenant
  INSERT INTO tenant_modules (tenant_id, module_id, status, visible, features)
  SELECT
    p_tenant_id,
    m.id,
    CASE
      WHEN m.key IN ('contentEngine', 'aiConsultant') THEN 'enabled'
      ELSE 'disabled'
    END AS status,
    true AS visible,
    CASE
      WHEN m.key = 'contentEngine' THEN ARRAY['realtime-generation', 'trend-analysis']
      WHEN m.key = 'aiConsultant' THEN ARRAY['document-upload', 'file-analysis']
      ELSE '{}'
    END AS features
  FROM modules m
  ON CONFLICT (tenant_id, module_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql;

-- 11. Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_modules_updated_at BEFORE UPDATE ON modules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tenant_modules_updated_at BEFORE UPDATE ON tenant_modules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 12. Grant permissions (adjust based on your auth setup)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON modules TO anon, authenticated;
GRANT SELECT ON tenant_modules TO authenticated;
GRANT SELECT ON tenant_module_capabilities TO authenticated;
GRANT ALL ON module_audit_log TO authenticated;

-- 13. Sample: Initialize modules for a test tenant
-- SELECT initialize_tenant_modules('00000000-0000-0000-0000-000000000000'::UUID);
-- IP Whitelist Management Tables

-- IP 화이트리스트 테이블
CREATE TABLE IF NOT EXISTS public.ip_whitelist (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    ip_address VARCHAR(45) NOT NULL, -- IPv4 or IPv6
    subnet_mask VARCHAR(3) DEFAULT '32', -- CIDR notation (e.g., 24, 32)
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES public.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ, -- Optional expiration
    UNIQUE(ip_address, subnet_mask)
);

-- IP 접근 로그 테이블
CREATE TABLE IF NOT EXISTS public.ip_access_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    ip_address VARCHAR(45) NOT NULL,
    user_id UUID REFERENCES public.users(id),
    access_type VARCHAR(20) NOT NULL, -- 'allowed', 'denied', 'suspicious'
    user_agent TEXT,
    path TEXT,
    method VARCHAR(10),
    status_code INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 보안 설정 테이블
CREATE TABLE IF NOT EXISTS public.security_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value JSONB NOT NULL,
    description TEXT,
    updated_by UUID REFERENCES public.users(id),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 기본 보안 설정 추가
INSERT INTO public.security_settings (setting_key, setting_value, description)
VALUES 
    ('ip_whitelist_enabled', '{"enabled": true}', 'Enable/disable IP whitelist globally'),
    ('rate_limiting', '{"average": 100, "period": "1m", "burst": 50}', 'Rate limiting configuration'),
    ('allowed_ip_ranges', '{"ranges": ["192.168.0.0/24", "10.0.0.0/8"]}', 'Default allowed IP ranges'),
    ('max_login_attempts', '{"attempts": 5, "lockout_duration": 900}', 'Login attempt limits'),
    ('super_admin_bypass_ip', '{"enabled": true}', 'Allow Super Admin to bypass IP restrictions')
ON CONFLICT (setting_key) DO NOTHING;

-- 기본 화이트리스트 IP 추가
INSERT INTO public.ip_whitelist (ip_address, subnet_mask, description, is_active)
VALUES 
    ('14.63.67.93', '32', 'Primary External IP', true),
    ('100.107.134.113', '32', 'Tailscale VPN IP', true),
    ('100.64.0.0', '10', 'Tailscale Network Range', true),
    ('192.168.0.202', '32', 'Server Local IP', true),
    ('127.0.0.1', '32', 'Localhost', true)
ON CONFLICT (ip_address, subnet_mask) DO UPDATE 
SET is_active = true, 
    description = EXCLUDED.description,
    updated_at = NOW();

-- Super Admin 권한 체크 함수
CREATE OR REPLACE FUNCTION is_super_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = user_id 
        AND role = 'super_admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS 정책 설정
ALTER TABLE public.ip_whitelist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ip_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_settings ENABLE ROW LEVEL SECURITY;

-- Super Admin만 IP 화이트리스트 관리 가능
CREATE POLICY "Super admins can manage IP whitelist" ON public.ip_whitelist
    FOR ALL USING (is_super_admin(auth.uid()));

-- Super Admin만 접근 로그 조회 가능
CREATE POLICY "Super admins can view access logs" ON public.ip_access_logs
    FOR SELECT USING (is_super_admin(auth.uid()));

-- Super Admin만 보안 설정 관리 가능
CREATE POLICY "Super admins can manage security settings" ON public.security_settings
    FOR ALL USING (is_super_admin(auth.uid()));

-- 인덱스 생성
CREATE INDEX idx_ip_whitelist_active ON public.ip_whitelist(is_active);
CREATE INDEX idx_ip_whitelist_ip ON public.ip_whitelist(ip_address);
CREATE INDEX idx_access_logs_ip ON public.ip_access_logs(ip_address);
CREATE INDEX idx_access_logs_created ON public.ip_access_logs(created_at DESC);

-- 트리거: updated_at 자동 업데이트
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ip_whitelist_updated_at
    BEFORE UPDATE ON public.ip_whitelist
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_security_settings_updated_at
    BEFORE UPDATE ON public.security_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
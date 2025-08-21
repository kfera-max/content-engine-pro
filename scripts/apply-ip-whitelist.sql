-- IP 화이트리스트 즉시 적용 스크립트
-- 데이터베이스에 직접 실행하여 즉시 IP를 추가할 수 있습니다

-- 기본 보안 설정 확인 및 추가
INSERT INTO public.security_settings (setting_key, setting_value, description)
VALUES 
    ('super_admin_bypass_ip', '{"enabled": true}', 'Allow Super Admin to bypass IP restrictions')
ON CONFLICT (setting_key) 
DO UPDATE SET setting_value = '{"enabled": true}';

-- 기본 화이트리스트 IP 추가/업데이트
INSERT INTO public.ip_whitelist (ip_address, subnet_mask, description, is_active)
VALUES 
    -- 외부 접속 IP
    ('14.63.67.93', '32', 'Primary External IP', true),
    
    -- Tailscale VPN
    ('100.107.134.113', '32', 'Tailscale VPN IP - Your Computer', true),
    ('100.64.0.0', '10', 'Tailscale Network Range (100.64.0.0 - 100.127.255.255)', true),
    
    -- 로컬 네트워크
    ('192.168.0.202', '32', 'Server Local IP', true),
    ('192.168.0.0', '24', 'Local Network Range', true),
    
    -- Docker 내부
    ('172.16.0.0', '12', 'Docker Internal Network', true),
    ('172.17.0.0', '16', 'Docker Bridge Network', true),
    
    -- 로컬호스트
    ('127.0.0.1', '32', 'Localhost', true),
    ('::1', '128', 'IPv6 Localhost', true)
    
ON CONFLICT (ip_address, subnet_mask) 
DO UPDATE SET 
    is_active = true,
    description = EXCLUDED.description,
    updated_at = NOW();

-- 활성화된 IP 목록 확인
SELECT 
    ip_address || '/' || subnet_mask as "CIDR",
    description,
    CASE WHEN is_active THEN '✅ Active' ELSE '❌ Inactive' END as status,
    created_at::date as added_date
FROM public.ip_whitelist
WHERE is_active = true
ORDER BY created_at DESC;

-- Super Admin 계정 확인 (role 또는 tier 필드 확인)
SELECT 
    p.id as user_id,
    p.email,
    p.name,
    COALESCE(p.role, p.tier::text) as admin_role,
    CASE 
        WHEN p.role = 'super_admin' OR p.tier = 'SUPER_ADMIN' THEN '✅ Super Admin'
        ELSE '❌ Not Super Admin'
    END as status
FROM public.profiles p
WHERE p.role = 'super_admin' 
   OR p.tier = 'SUPER_ADMIN'
   OR p.email LIKE '%admin%';

-- 보안 설정 상태 확인
SELECT 
    setting_key,
    setting_value,
    CASE 
        WHEN setting_key = 'ip_whitelist_enabled' AND setting_value->>'enabled' = 'true' THEN '✅ IP Whitelist Active'
        WHEN setting_key = 'super_admin_bypass_ip' AND setting_value->>'enabled' = 'true' THEN '✅ Super Admin Can Bypass'
        ELSE '❌ Disabled'
    END as status
FROM public.security_settings
WHERE setting_key IN ('ip_whitelist_enabled', 'super_admin_bypass_ip');
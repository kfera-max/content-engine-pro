const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const yaml = require('js-yaml');
const { createClient } = require('@supabase/supabase-js');

// Supabase 클라이언트 초기화
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY // 서버 사이드용 서비스 키
);

// Traefik 동적 설정 파일 경로
const TRAEFIK_CONFIG_PATH = '/etc/traefik/dynamic/ip-whitelist.yml';
const TRAEFIK_CONFIG_DIR = path.dirname(TRAEFIK_CONFIG_PATH);

// 인증 미들웨어
const requireSuperAdmin = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      // IP 체크로 폴백
      const clientIP = req.headers['x-real-ip'] || 
                       req.headers['x-forwarded-for']?.split(',')[0] || 
                       req.ip;
      
      // 특정 IP에서는 토큰 없이도 접근 가능 (선택사항)
      const trustedIPs = ['127.0.0.1', '192.168.0.202'];
      if (!trustedIPs.includes(clientIP)) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
    }

    if (token) {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) {
        return res.status(401).json({ error: 'Invalid token' });
      }

      // Super Admin 권한 체크
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, tier')
        .eq('id', user.id)
        .single();

      const isSuperAdmin = profile?.role === 'super_admin' || 
                           profile?.tier === 'SUPER_ADMIN';

      if (!isSuperAdmin) {
        return res.status(403).json({ error: 'Forbidden: Super Admin access required' });
      }

      req.user = user;
      req.isSuperAdmin = true;
    }
    
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// IP 화이트리스트 조회
router.get('/ip-whitelist', requireSuperAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('ip_whitelist')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error('Error fetching IP whitelist:', error);
    res.status(500).json({ error: 'Failed to fetch IP whitelist' });
  }
});

// IP 추가
router.post('/ip-whitelist', requireSuperAdmin, async (req, res) => {
  try {
    const { ip_address, subnet_mask = '32', description, expires_at } = req.body;

    // IP 유효성 검사
    if (!isValidIP(ip_address)) {
      return res.status(400).json({ error: 'Invalid IP address' });
    }

    const { data, error } = await supabase
      .from('ip_whitelist')
      .insert({
        ip_address,
        subnet_mask,
        description,
        expires_at,
        created_by: req.user.id
      })
      .select()
      .single();

    if (error) throw error;

    // Traefik 설정 업데이트
    await updateTraefikConfig();

    // 접근 로그 기록
    await logAccess(ip_address, req.user.id, 'whitelist_added');

    res.json({ message: 'IP added successfully', data });
  } catch (error) {
    console.error('Error adding IP:', error);
    res.status(500).json({ error: 'Failed to add IP' });
  }
});

// IP 수정
router.put('/ip-whitelist/:id', requireSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active, description, expires_at } = req.body;

    const { data, error } = await supabase
      .from('ip_whitelist')
      .update({
        is_active,
        description,
        expires_at,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Traefik 설정 업데이트
    await updateTraefikConfig();

    res.json({ message: 'IP updated successfully', data });
  } catch (error) {
    console.error('Error updating IP:', error);
    res.status(500).json({ error: 'Failed to update IP' });
  }
});

// IP 삭제
router.delete('/ip-whitelist/:id', requireSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('ip_whitelist')
      .delete()
      .eq('id', id);

    if (error) throw error;

    // Traefik 설정 업데이트
    await updateTraefikConfig();

    res.json({ message: 'IP deleted successfully' });
  } catch (error) {
    console.error('Error deleting IP:', error);
    res.status(500).json({ error: 'Failed to delete IP' });
  }
});

// 보안 설정 조회
router.get('/security-settings', requireSuperAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('security_settings')
      .select('*');

    if (error) throw error;
    
    // 설정을 객체로 변환
    const settings = {};
    data.forEach(item => {
      settings[item.setting_key] = item.setting_value;
    });
    
    res.json(settings);
  } catch (error) {
    console.error('Error fetching security settings:', error);
    res.status(500).json({ error: 'Failed to fetch security settings' });
  }
});

// 보안 설정 업데이트
router.put('/security-settings', requireSuperAdmin, async (req, res) => {
  try {
    const updates = req.body;
    
    for (const [key, value] of Object.entries(updates)) {
      await supabase
        .from('security_settings')
        .upsert({
          setting_key: key,
          setting_value: value,
          updated_by: req.user.id
        });
    }

    // IP 화이트리스트가 비활성화되면 Traefik 설정 업데이트
    if ('ip_whitelist_enabled' in updates) {
      await updateTraefikConfig();
    }

    res.json({ message: 'Settings updated successfully' });
  } catch (error) {
    console.error('Error updating security settings:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// 접근 로그 조회
router.get('/access-logs', requireSuperAdmin, async (req, res) => {
  try {
    const { limit = 100, offset = 0, ip_address, access_type } = req.query;
    
    let query = supabase
      .from('ip_access_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (ip_address) {
      query = query.eq('ip_address', ip_address);
    }
    
    if (access_type) {
      query = query.eq('access_type', access_type);
    }

    const { data, error } = await query;

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error('Error fetching access logs:', error);
    res.status(500).json({ error: 'Failed to fetch access logs' });
  }
});

// Traefik 동적 설정 업데이트
async function updateTraefikConfig() {
  try {
    // 활성화된 IP 목록 가져오기
    const { data: ipList, error } = await supabase
      .from('ip_whitelist')
      .select('ip_address, subnet_mask')
      .eq('is_active', true)
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);

    if (error) throw error;

    // 보안 설정 가져오기
    const { data: settings } = await supabase
      .from('security_settings')
      .select('*');

    const settingsMap = {};
    settings?.forEach(s => {
      settingsMap[s.setting_key] = s.setting_value;
    });

    // IP 화이트리스트가 비활성화되어 있으면 빈 설정 생성
    if (!settingsMap.ip_whitelist_enabled?.enabled) {
      await fs.writeFile(TRAEFIK_CONFIG_PATH, '# IP Whitelist disabled');
      return;
    }

    // YAML 설정 생성
    const sourceRange = [
      '127.0.0.1/32', // 로컬호스트 항상 허용
      ...ipList.map(ip => `${ip.ip_address}/${ip.subnet_mask}`)
    ];

    // 기본 허용 범위 추가
    if (settingsMap.allowed_ip_ranges?.ranges) {
      sourceRange.push(...settingsMap.allowed_ip_ranges.ranges);
    }

    const config = {
      http: {
        middlewares: {
          'ip-whitelist': {
            ipWhiteList: {
              sourceRange: [...new Set(sourceRange)], // 중복 제거
              ipStrategy: {
                depth: 0
              }
            }
          },
          'rate-limit': {
            rateLimit: settingsMap.rate_limiting || {
              average: 100,
              period: '1m',
              burst: 50
            }
          },
          'security-headers': {
            headers: {
              frameDeny: true,
              browserXssFilter: true,
              contentTypeNosniff: true,
              forceSTSHeader: true,
              stsIncludeSubdomains: true,
              stsPreload: true,
              stsSeconds: 315360000,
              customFrameOptionsValue: 'SAMEORIGIN'
            }
          }
        }
      }
    };

    // 디렉토리 생성 (없는 경우)
    await fs.mkdir(TRAEFIK_CONFIG_DIR, { recursive: true });

    // YAML 파일 작성
    const yamlStr = yaml.dump(config, { indent: 2 });
    await fs.writeFile(TRAEFIK_CONFIG_PATH, yamlStr);

    console.log('Traefik configuration updated successfully');
  } catch (error) {
    console.error('Error updating Traefik config:', error);
    throw error;
  }
}

// IP 유효성 검사
function isValidIP(ip) {
  // IPv4 패턴
  const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
  // IPv6 패턴 (간단한 검사)
  const ipv6Pattern = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;
  
  if (ipv4Pattern.test(ip)) {
    const parts = ip.split('.');
    return parts.every(part => parseInt(part) >= 0 && parseInt(part) <= 255);
  }
  
  return ipv6Pattern.test(ip);
}

// 접근 로그 기록
async function logAccess(ip_address, user_id, access_type) {
  try {
    await supabase
      .from('ip_access_logs')
      .insert({
        ip_address,
        user_id,
        access_type,
        created_at: new Date().toISOString()
      });
  } catch (error) {
    console.error('Error logging access:', error);
  }
}

module.exports = router;
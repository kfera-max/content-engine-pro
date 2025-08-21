const express = require('express');
const router = express.Router();
const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// JWT 토큰에서 사용자 정보 추출 및 Super Admin 체크
router.use('/auth/check', async (req, res) => {
  try {
    // Authorization 헤더에서 토큰 추출
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.json({ 
        authenticated: false, 
        is_super_admin: false 
      });
    }

    const token = authHeader.replace('Bearer ', '');
    
    // Supabase로 토큰 검증
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.json({ 
        authenticated: false, 
        is_super_admin: false 
      });
    }

    // Super Admin 권한 체크
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, tier')
      .eq('id', user.id)
      .single();

    const isSuperAdmin = profile?.role === 'super_admin' || 
                         profile?.tier === 'SUPER_ADMIN';

    // 응답 헤더에 인증 정보 추가 (Traefik이 읽을 수 있도록)
    res.set({
      'X-Auth-User': user.id,
      'X-Auth-Email': user.email,
      'X-Is-Super-Admin': isSuperAdmin.toString(),
      'X-Client-IP': req.ip || req.connection.remoteAddress
    });

    return res.json({
      authenticated: true,
      is_super_admin: isSuperAdmin,
      user_id: user.id,
      email: user.email,
      client_ip: req.ip || req.connection.remoteAddress
    });

  } catch (error) {
    console.error('Auth check error:', error);
    return res.status(500).json({ 
      authenticated: false, 
      is_super_admin: false,
      error: 'Internal server error' 
    });
  }
});

// IP 화이트리스트 체크 (Super Admin 바이패스 포함)
router.use('/ip/check', async (req, res) => {
  try {
    const clientIP = req.headers['x-real-ip'] || 
                     req.headers['x-forwarded-for']?.split(',')[0] || 
                     req.ip || 
                     req.connection.remoteAddress;

    // 토큰이 있으면 Super Admin 체크
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);
      
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, tier')
          .eq('id', user.id)
          .single();

        const isSuperAdmin = profile?.role === 'super_admin' || 
                           profile?.tier === 'SUPER_ADMIN';

        if (isSuperAdmin) {
          // Super Admin은 IP 체크 우회
          return res.json({
            allowed: true,
            reason: 'super_admin_bypass',
            client_ip: clientIP,
            user_id: user.id
          });
        }
      }
    }

    // IP 화이트리스트 체크
    const { data: settings } = await supabase
      .from('security_settings')
      .select('setting_value')
      .eq('setting_key', 'ip_whitelist_enabled')
      .single();

    if (!settings?.setting_value?.enabled) {
      // IP 화이트리스트가 비활성화된 경우
      return res.json({
        allowed: true,
        reason: 'whitelist_disabled',
        client_ip: clientIP
      });
    }

    // 활성화된 IP 목록 확인
    const { data: ipList } = await supabase
      .from('ip_whitelist')
      .select('ip_address, subnet_mask')
      .eq('is_active', true)
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);

    // IP 매칭 확인
    const isAllowed = checkIPMatch(clientIP, ipList || []);

    // 접근 로그 기록
    await supabase
      .from('ip_access_logs')
      .insert({
        ip_address: clientIP,
        access_type: isAllowed ? 'allowed' : 'denied',
        path: req.path,
        method: req.method,
        user_agent: req.headers['user-agent']
      });

    return res.json({
      allowed: isAllowed,
      reason: isAllowed ? 'ip_whitelisted' : 'ip_not_whitelisted',
      client_ip: clientIP
    });

  } catch (error) {
    console.error('IP check error:', error);
    return res.status(500).json({
      allowed: false,
      reason: 'error',
      error: 'Internal server error'
    });
  }
});

// IP 매칭 함수
function checkIPMatch(clientIP, ipList) {
  // 로컬호스트는 항상 허용
  if (clientIP === '127.0.0.1' || clientIP === '::1') {
    return true;
  }

  // IP 정규화 (IPv6 대응)
  const normalizedIP = clientIP.replace(/^::ffff:/, '');

  for (const entry of ipList) {
    const { ip_address, subnet_mask } = entry;
    
    if (subnet_mask === '32') {
      // 단일 IP 매칭
      if (normalizedIP === ip_address) {
        return true;
      }
    } else {
      // 서브넷 매칭
      if (isInSubnet(normalizedIP, ip_address, subnet_mask)) {
        return true;
      }
    }
  }

  return false;
}

// 서브넷 매칭 함수
function isInSubnet(ip, subnet, mask) {
  const ipParts = ip.split('.').map(Number);
  const subnetParts = subnet.split('.').map(Number);
  const maskBits = parseInt(mask);
  
  if (ipParts.length !== 4 || subnetParts.length !== 4) {
    return false;
  }

  const ipBinary = ipParts.reduce((acc, part) => (acc << 8) | part, 0);
  const subnetBinary = subnetParts.reduce((acc, part) => (acc << 8) | part, 0);
  const maskBinary = (0xFFFFFFFF << (32 - maskBits)) >>> 0;

  return (ipBinary & maskBinary) === (subnetBinary & maskBinary);
}

module.exports = router;
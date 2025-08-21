#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs').promises;
const path = require('path');
const yaml = require('js-yaml');

// 환경 변수 또는 기본값 사용
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'your-service-key';
const TRAEFIK_CONFIG_PATH = process.env.TRAEFIK_CONFIG_PATH || '/home/egskin/my-project/traefik/dynamic/ip-whitelist.yml';

// Supabase 클라이언트 초기화
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function updateTraefikConfig() {
  try {
    console.log('Fetching IP whitelist from database...');
    
    // 활성화된 IP 목록 가져오기
    const { data: ipList, error: ipError } = await supabase
      .from('ip_whitelist')
      .select('ip_address, subnet_mask')
      .eq('is_active', true)
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);

    if (ipError) {
      console.error('Error fetching IP whitelist:', ipError);
      return;
    }

    // 보안 설정 가져오기
    const { data: settings, error: settingsError } = await supabase
      .from('security_settings')
      .select('*');

    if (settingsError) {
      console.error('Error fetching security settings:', settingsError);
      return;
    }

    const settingsMap = {};
    settings?.forEach(s => {
      settingsMap[s.setting_key] = s.setting_value;
    });

    // IP 화이트리스트가 비활성화되어 있으면 빈 설정 생성
    if (!settingsMap.ip_whitelist_enabled?.enabled) {
      console.log('IP whitelist is disabled, creating empty config...');
      const emptyConfig = {
        http: {
          middlewares: {
            'ip-whitelist-disabled': {
              headers: {
                comment: 'IP Whitelist is currently disabled'
              }
            }
          }
        }
      };
      
      await fs.mkdir(path.dirname(TRAEFIK_CONFIG_PATH), { recursive: true });
      await fs.writeFile(TRAEFIK_CONFIG_PATH, yaml.dump(emptyConfig));
      console.log('Traefik configuration updated (IP whitelist disabled)');
      return;
    }

    // IP 목록 구성
    const sourceRange = [
      '127.0.0.1/32', // 로컬호스트 항상 허용
      '172.16.0.0/12', // Docker 내부 네트워크
      '192.168.0.202/32', // 서버 자체 IP
      '14.63.67.93/32', // Primary External IP
      '100.107.134.113/32', // Tailscale VPN IP
      '100.64.0.0/10', // Tailscale Network Range
    ];

    // 데이터베이스의 IP 추가
    if (ipList && ipList.length > 0) {
      ipList.forEach(ip => {
        sourceRange.push(`${ip.ip_address}/${ip.subnet_mask}`);
      });
    }

    // 기본 허용 범위 추가 (설정에서)
    if (settingsMap.allowed_ip_ranges?.ranges) {
      sourceRange.push(...settingsMap.allowed_ip_ranges.ranges);
    }

    // 중복 제거
    const uniqueIPs = [...new Set(sourceRange)];

    console.log(`Configuring ${uniqueIPs.length} IP addresses/ranges`);

    // Traefik 설정 생성
    const config = {
      http: {
        middlewares: {
          // IP 화이트리스트
          'ip-whitelist': {
            ipWhiteList: {
              sourceRange: uniqueIPs,
              ipStrategy: {
                depth: 0 // 프록시 뒤에 있을 경우 조정 필요
              }
            }
          },
          
          // 레이트 리미팅
          'rate-limit': {
            rateLimit: settingsMap.rate_limiting || {
              average: 100,
              period: '1m',
              burst: 50
            }
          },
          
          // 보안 헤더
          'security-headers': {
            headers: {
              frameDeny: true,
              browserXssFilter: true,
              contentTypeNosniff: true,
              forceSTSHeader: false, // HTTP 환경에서는 false
              customFrameOptionsValue: 'SAMEORIGIN',
              referrerPolicy: 'strict-origin-when-cross-origin',
              customRequestHeaders: {
                'X-Frame-Options': 'SAMEORIGIN',
                'X-Content-Type-Options': 'nosniff',
                'X-XSS-Protection': '1; mode=block'
              }
            }
          },

          // 통합 미들웨어 체인
          'secure-chain': {
            chain: {
              middlewares: [
                'ip-whitelist',
                'rate-limit',
                'security-headers'
              ]
            }
          }
        },
        
        // 라우터 설정 (예시)
        routers: {
          'content-engine-secure': {
            rule: 'Host(`content.local`) || Host(`192.168.0.202`)',
            entryPoints: ['web'],
            middlewares: ['secure-chain'],
            service: 'content-engine'
          }
        }
      }
    };

    // 디렉토리 생성
    await fs.mkdir(path.dirname(TRAEFIK_CONFIG_PATH), { recursive: true });

    // YAML 파일 작성
    const yamlStr = yaml.dump(config, { 
      indent: 2,
      lineWidth: -1,
      noRefs: true
    });
    
    await fs.writeFile(TRAEFIK_CONFIG_PATH, yamlStr);
    
    console.log('Traefik configuration updated successfully');
    console.log(`Configuration written to: ${TRAEFIK_CONFIG_PATH}`);
    
    // 설정 내용 출력 (디버깅용)
    console.log('\nConfigured IP ranges:');
    uniqueIPs.forEach(ip => console.log(`  - ${ip}`));
    
  } catch (error) {
    console.error('Error updating Traefik config:', error);
    process.exit(1);
  }
}

// 주기적으로 실행하거나 이벤트 기반으로 실행
if (require.main === module) {
  updateTraefikConfig();
  
  // 옵션: 주기적으로 업데이트 (5분마다)
  if (process.argv.includes('--watch')) {
    console.log('Watching for changes (updating every 5 minutes)...');
    setInterval(updateTraefikConfig, 5 * 60 * 1000);
  }
}
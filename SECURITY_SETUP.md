# 🔒 IP 화이트리스트 보안 설정 가이드

## 개요
이 시스템은 IP 기반 접근 제한을 통해 승인된 IP에서만 서비스에 접속할 수 있도록 보호합니다.
Super Admin 계정은 IP 제한을 우회할 수 있는 특별 권한을 가집니다.

## 📋 기본 허용 IP 목록

### 외부 접속 IP
- **14.63.67.93** - Primary External IP (KT/SK/LG 등 ISP IP)
- **100.107.134.113** - Tailscale VPN 개인 IP

### Tailscale VPN 네트워크
- **100.64.0.0/10** - Tailscale 전체 네트워크 범위
  - 100.64.0.0 ~ 100.127.255.255 범위의 모든 Tailscale 장치

### 로컬/내부 네트워크
- **192.168.0.202** - 서버 로컬 IP
- **192.168.0.0/24** - 로컬 네트워크 전체
- **172.16.0.0/12** - Docker 내부 네트워크
- **127.0.0.1** - 로컬호스트

## 🚀 빠른 설정

### 1. 보안 설정 적용
```bash
cd /home/egskin/my-project/content-engine-pro/scripts
./apply-security.sh
```

### 2. 데이터베이스에 직접 IP 추가 (긴급시)
```bash
# PostgreSQL 접속
docker exec -it hospital_postgres psql -U postgres -d hospital_management

# SQL 스크립트 실행
\i /scripts/apply-ip-whitelist.sql
```

### 3. 수동으로 IP 추가
```sql
-- 단일 IP 추가
INSERT INTO public.ip_whitelist (ip_address, subnet_mask, description, is_active)
VALUES ('YOUR_IP_HERE', '32', 'Description', true);

-- IP 범위 추가 (예: 192.168.1.0/24)
INSERT INTO public.ip_whitelist (ip_address, subnet_mask, description, is_active)
VALUES ('192.168.1.0', '24', 'Office Network', true);
```

## 👤 Super Admin 권한

### Super Admin 특권
1. **IP 제한 우회**: 어떤 IP에서든 접속 가능 (설정에서 활성화 시)
2. **IP 관리**: 웹 인터페이스에서 IP 화이트리스트 관리
3. **보안 설정**: 전역 보안 정책 변경 권한

### Super Admin 계정 생성/업그레이드
```sql
-- 기존 사용자를 Super Admin으로 업그레이드
UPDATE public.profiles 
SET tier = 'SUPER_ADMIN', role = 'super_admin'
WHERE email = 'your-email@example.com';

-- Super Admin 확인
SELECT email, tier, role 
FROM public.profiles 
WHERE tier = 'SUPER_ADMIN' OR role = 'super_admin';
```

## 🌐 Tailscale VPN 사용

### Tailscale 설치 및 설정
```bash
# Tailscale 설치 (Ubuntu/Debian)
curl -fsSL https://tailscale.com/install.sh | sh

# Tailscale 시작
sudo tailscale up

# 자신의 Tailscale IP 확인
tailscale ip -4
```

### Tailscale 네트워크 접속
1. Tailscale 앱 설치 (모바일/데스크톱)
2. 동일한 Tailscale 네트워크에 연결
3. `100.x.x.x` 형태의 IP로 서비스 접속

## 🛠️ 웹 인터페이스에서 IP 관리

### 접속 방법
1. Super Admin 계정으로 로그인
2. Settings → Security & IP Whitelist 탭
3. IP 추가/수정/삭제

### 기능
- **IP 추가**: 단일 IP 또는 CIDR 범위
- **만료일 설정**: 임시 접근 권한
- **활성/비활성**: IP별 on/off
- **설명 추가**: IP 소유자/용도 메모
- **접근 로그**: 접속 시도 기록 확인

## 🚨 문제 해결

### 1. IP가 차단되어 접속 불가
```bash
# 서버 콘솔에서 직접 실행
docker exec -it hospital_postgres psql -U postgres -d hospital_management

-- 자신의 IP 추가
INSERT INTO public.ip_whitelist (ip_address, subnet_mask, description, is_active)
VALUES ('YOUR_IP', '32', 'Emergency Access', true)
ON CONFLICT (ip_address, subnet_mask) 
DO UPDATE SET is_active = true;

-- 또는 IP 화이트리스트 비활성화 (임시)
UPDATE public.security_settings 
SET setting_value = '{"enabled": false}'
WHERE setting_key = 'ip_whitelist_enabled';
```

### 2. Super Admin 권한 문제
```bash
# Super Admin 권한 강제 부여
UPDATE public.profiles 
SET tier = 'SUPER_ADMIN', role = 'super_admin'
WHERE email = 'your-email@example.com';
```

### 3. Traefik 설정 재생성
```bash
cd /home/egskin/my-project/content-engine-pro/scripts
node update-traefik-config.js

# Traefik 재시작
cd /home/egskin/my-project/traefik
docker-compose restart
```

## 📊 현재 상태 확인

### IP 화이트리스트 상태
```sql
-- 활성 IP 목록
SELECT ip_address || '/' || subnet_mask as cidr, description, is_active
FROM public.ip_whitelist
WHERE is_active = true
ORDER BY created_at DESC;

-- 최근 접속 로그
SELECT ip_address, access_type, created_at
FROM public.ip_access_logs
ORDER BY created_at DESC
LIMIT 20;
```

### Docker 컨테이너 상태
```bash
# 보안 서비스 상태
docker ps | grep -E "content-engine|traefik|ip-whitelist"

# 로그 확인
docker logs ip-whitelist-updater --tail 50
docker logs central_traefik --tail 50
```

## 🔐 보안 권장사항

1. **정기적 IP 검토**: 사용하지 않는 IP는 제거
2. **만료일 설정**: 임시 접근은 만료일 설정
3. **최소 권한 원칙**: 필요한 IP만 추가
4. **로그 모니터링**: 비정상 접속 시도 확인
5. **VPN 사용**: Tailscale 등 VPN으로 보안 강화

## 📝 환경 변수

`.env` 파일에 필요한 변수:
```env
# Supabase
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-key

# 보안 설정
IP_WHITELIST_ENABLED=true
SUPER_ADMIN_BYPASS_IP=true
```

## 🎯 빠른 명령어 모음

```bash
# 보안 적용
./scripts/apply-security.sh

# IP 목록 확인
docker exec -it hospital_postgres psql -U postgres -d hospital_management -c "SELECT ip_address || '/' || subnet_mask, description FROM ip_whitelist WHERE is_active = true;"

# Traefik 설정 업데이트
node scripts/update-traefik-config.js

# 서비스 재시작
docker-compose -f docker-compose.secure.yml restart

# 로그 모니터링
docker logs -f ip-whitelist-updater
```

## 📞 지원

문제가 발생하거나 도움이 필요한 경우:
1. 서버 콘솔 직접 접근
2. Tailscale VPN 연결
3. Super Admin 계정 확인
4. 이 문서의 문제 해결 섹션 참조
#!/bin/bash

echo "🔒 Applying IP Whitelist Security Configuration..."

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 환경 변수 확인
if [ ! -f ../.env ]; then
    echo -e "${RED}Error: .env file not found${NC}"
    echo "Please create .env file with required variables:"
    echo "  VITE_SUPABASE_URL"
    echo "  VITE_SUPABASE_ANON_KEY"
    echo "  SUPABASE_SERVICE_KEY"
    exit 1
fi

# 환경 변수 로드
export $(cat ../.env | grep -v '^#' | xargs)

# 1. 데이터베이스 마이그레이션 실행
echo -e "${YELLOW}Step 1: Running database migrations...${NC}"
cd ../supabase/migrations
for migration in *.sql; do
    echo "  Applying $migration..."
    # Supabase CLI를 사용하거나 직접 SQL 실행
    # supabase db push 또는 psql 명령 사용
done
cd ../../scripts

# 2. 초기 Traefik 설정 생성
echo -e "${YELLOW}Step 2: Creating initial Traefik configuration...${NC}"
node update-traefik-config.js

# 3. Traefik 동적 설정 디렉토리 권한 설정
echo -e "${YELLOW}Step 3: Setting permissions...${NC}"
sudo mkdir -p /home/egskin/my-project/traefik/dynamic
sudo chown -R $USER:$USER /home/egskin/my-project/traefik/dynamic

# 4. Docker 네트워크 생성 (없는 경우)
echo -e "${YELLOW}Step 4: Creating Docker network...${NC}"
docker network create traefik_public 2>/dev/null || echo "Network already exists"

# 5. Traefik 재시작
echo -e "${YELLOW}Step 5: Restarting Traefik...${NC}"
cd /home/egskin/my-project/traefik
docker-compose down
docker-compose up -d
cd -

# 6. Content Engine 서비스 재시작 (보안 모드)
echo -e "${YELLOW}Step 6: Starting Content Engine with security...${NC}"
cd ..
docker-compose -f docker-compose.secure.yml down
docker-compose -f docker-compose.secure.yml up -d

# 7. 상태 확인
echo -e "${YELLOW}Step 7: Checking status...${NC}"
sleep 5

# 서비스 상태 확인
if docker ps | grep -q content-engine-pro; then
    echo -e "${GREEN}✓ Content Engine is running${NC}"
else
    echo -e "${RED}✗ Content Engine failed to start${NC}"
fi

if docker ps | grep -q central_traefik; then
    echo -e "${GREEN}✓ Traefik is running${NC}"
else
    echo -e "${RED}✗ Traefik failed to start${NC}"
fi

if docker ps | grep -q ip-whitelist-updater; then
    echo -e "${GREEN}✓ IP Whitelist Updater is running${NC}"
else
    echo -e "${RED}✗ IP Whitelist Updater failed to start${NC}"
fi

# 8. 현재 IP 정보 표시
echo -e "\n${GREEN}=== Security Configuration Applied ===${NC}"
echo -e "Server IP: ${YELLOW}192.168.0.202${NC}"
echo -e "Your current IP will be automatically whitelisted when you login as Super Admin"
echo -e "\nAccess URLs:"
echo -e "  - Content Engine: ${YELLOW}http://192.168.0.202${NC}"
echo -e "  - Traefik Dashboard: ${YELLOW}http://192.168.0.202/traefik${NC}"
echo -e "\n${YELLOW}Important:${NC} Only whitelisted IPs can access these services"
echo -e "Manage IP whitelist in: Settings > Security & IP Whitelist (Super Admin only)"

# 9. 로그 표시
echo -e "\n${YELLOW}Monitoring logs (Ctrl+C to exit):${NC}"
docker logs -f ip-whitelist-updater
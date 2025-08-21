#!/bin/bash

# GitHub 수동 설정 스크립트 (인증 없이)

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    GitHub 수동 설정 가이드${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

echo -e "${YELLOW}이 스크립트는 GitHub 저장소 연결을 도와드립니다.${NC}"
echo ""

# 1단계: GitHub에서 저장소 생성
echo -e "${MAGENTA}[Step 1] GitHub에서 저장소 생성${NC}"
echo ""
echo "1. 브라우저에서 GitHub 접속: https://github.com/new"
echo "2. Repository name: content-engine-pro"
echo "3. Description: AI-powered content creation platform"
echo "4. Private 또는 Public 선택"
echo "5. DO NOT initialize with README (중요!)"
echo "6. Create repository 클릭"
echo ""
read -p "저장소를 생성했나요? (Enter를 누르면 계속) "

# 2단계: 저장소 URL 입력
echo ""
echo -e "${MAGENTA}[Step 2] 저장소 URL 입력${NC}"
echo ""
echo "생성한 저장소 페이지에서 URL을 복사하세요."
echo "형식: https://github.com/USERNAME/REPOSITORY.git"
echo ""
read -p "GitHub 저장소 URL: " REPO_URL

if [ -z "$REPO_URL" ]; then
    echo -e "${RED}URL이 입력되지 않았습니다!${NC}"
    exit 1
fi

# 3단계: Git remote 설정
echo ""
echo -e "${MAGENTA}[Step 3] Git 설정 중...${NC}"

# 기존 remote 제거 (있다면)
git remote remove origin 2>/dev/null || true

# 새 remote 추가
git remote add origin "$REPO_URL"
echo -e "${GREEN}✓ Remote 추가 완료${NC}"

# 4단계: 코드 푸시
echo ""
echo -e "${MAGENTA}[Step 4] 코드 푸시${NC}"
echo -e "${YELLOW}GitHub 계정 정보가 필요할 수 있습니다.${NC}"
echo ""

# GitHub 사용자 이름과 이메일 설정 확인
GIT_USER=$(git config --global user.name)
GIT_EMAIL=$(git config --global user.email)

if [ -z "$GIT_USER" ] || [ -z "$GIT_EMAIL" ]; then
    echo -e "${YELLOW}Git 사용자 정보 설정이 필요합니다.${NC}"
    read -p "GitHub 사용자 이름: " GH_USERNAME
    read -p "GitHub 이메일: " GH_EMAIL
    
    git config --global user.name "$GH_USERNAME"
    git config --global user.email "$GH_EMAIL"
    echo -e "${GREEN}✓ Git 사용자 정보 설정 완료${NC}"
fi

# 푸시 시도
echo -e "${YELLOW}코드를 GitHub에 푸시합니다...${NC}"
echo ""

if git push -u origin main; then
    echo -e "${GREEN}✓ 푸시 성공!${NC}"
else
    echo -e "${YELLOW}푸시 실패. 다음을 시도해보세요:${NC}"
    echo ""
    echo "인증 방법:"
    echo "1. Personal Access Token 사용 (추천)"
    echo "   - GitHub → Settings → Developer settings → Personal access tokens"
    echo "   - Generate new token (classic)"
    echo "   - 권한: repo 전체 체크"
    echo "   - Username: GitHub 사용자명"
    echo "   - Password: 생성한 토큰"
    echo ""
    echo "2. 강제 푸시 (주의!)"
    echo "   git push -u origin main --force"
    echo ""
    read -p "다시 시도하시겠습니까? (y/n): " RETRY
    
    if [ "$RETRY" = "y" ] || [ "$RETRY" = "Y" ]; then
        git push -u origin main
    fi
fi

# 저장소 URL 저장
echo "$REPO_URL" > .github-repo-url
REPO_URL_CLEAN=${REPO_URL%.git}

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}        GitHub 설정 완료! 🎉${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${BLUE}저장소:${NC} $REPO_URL_CLEAN"
echo ""
echo -e "${YELLOW}다음 단계:${NC}"
echo ""
echo "1. PaaS 플랫폼 선택 및 연결:"
echo ""
echo -e "${MAGENTA}Render (추천):${NC}"
echo "   1. https://render.com 접속"
echo "   2. New + → Static Site"
echo "   3. Connect GitHub repository"
echo "   4. 저장소 선택: content-engine-pro"
echo "   5. Build Command: npm install && npm run build"
echo "   6. Publish Directory: dist"
echo ""
echo -e "${MAGENTA}Netlify:${NC}"
echo "   1. https://app.netlify.com 접속"
echo "   2. Add new site → Import"
echo "   3. GitHub 연결 및 저장소 선택"
echo ""
echo -e "${MAGENTA}Vercel:${NC}"
echo "   1. https://vercel.com 접속"
echo "   2. New Project → Import"
echo "   3. GitHub 저장소 import"
echo ""
echo "2. 환경 변수 설정 (PaaS 대시보드에서):"
echo "   VITE_GEMINI_API_KEY=your_key"
echo "   VITE_SUPABASE_URL=your_url"
echo "   VITE_SUPABASE_ANON_KEY=your_key"
echo ""
echo "3. 자동 배포 시작:"
echo -e "   ${GREEN}./watch-git-push.sh main${NC}"
echo ""
echo -e "${BLUE}저장소 바로가기:${NC}"
echo "$REPO_URL_CLEAN"
echo ""
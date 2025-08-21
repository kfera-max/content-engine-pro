#!/bin/bash

# GitHub 저장소 자동 설정 스크립트

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    GitHub Repository Setup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 현재 디렉토리 확인
CURRENT_DIR=$(pwd)
PROJECT_NAME="content-engine-pro"

echo -e "${YELLOW}프로젝트: $PROJECT_NAME${NC}"
echo -e "${YELLOW}디렉토리: $CURRENT_DIR${NC}"
echo ""

# GitHub CLI 인증 확인
echo -e "${YELLOW}[1/5] GitHub 인증 확인...${NC}"
if ! gh auth status &>/dev/null; then
    echo -e "${RED}GitHub에 로그인이 필요합니다.${NC}"
    echo -e "${YELLOW}다음 명령어를 실행하여 로그인하세요:${NC}"
    echo ""
    echo -e "${GREEN}gh auth login${NC}"
    echo ""
    echo "옵션:"
    echo "  1. GitHub.com 선택"
    echo "  2. HTTPS 선택"
    echo "  3. 브라우저로 인증 또는 토큰 입력"
    echo ""
    echo -e "${YELLOW}로그인 후 이 스크립트를 다시 실행하세요.${NC}"
    exit 1
fi

echo -e "${GREEN}✓ GitHub 인증 완료${NC}"

# GitHub 사용자 정보 가져오기
GH_USER=$(gh api user -q .login)
echo -e "${GREEN}✓ GitHub 사용자: $GH_USER${NC}"

# 저장소 이름 설정
echo -e "${YELLOW}[2/5] 저장소 설정...${NC}"
read -p "저장소 이름 (기본: content-engine-pro): " REPO_NAME
REPO_NAME=${REPO_NAME:-content-engine-pro}

# 저장소 설명
read -p "저장소 설명 (선택사항): " REPO_DESC
REPO_DESC=${REPO_DESC:-"AI-powered content creation platform with auto-deployment"}

# 공개/비공개 선택
echo "저장소 공개 설정:"
echo "1) Public (공개)"
echo "2) Private (비공개)"
read -p "선택 (1 또는 2, 기본: 2): " VISIBILITY_CHOICE
VISIBILITY_CHOICE=${VISIBILITY_CHOICE:-2}

if [ "$VISIBILITY_CHOICE" = "1" ]; then
    VISIBILITY="--public"
    VISIBILITY_TEXT="공개"
else
    VISIBILITY="--private"
    VISIBILITY_TEXT="비공개"
fi

# 저장소 생성
echo -e "${YELLOW}[3/5] GitHub 저장소 생성 중...${NC}"
echo "  이름: $REPO_NAME"
echo "  설명: $REPO_DESC"
echo "  공개: $VISIBILITY_TEXT"
echo ""

if gh repo create "$REPO_NAME" --description "$REPO_DESC" $VISIBILITY --source=. --remote=origin --push; then
    echo -e "${GREEN}✓ 저장소 생성 및 푸시 완료!${NC}"
    REPO_URL="https://github.com/$GH_USER/$REPO_NAME"
else
    # 이미 존재하는 경우 처리
    echo -e "${YELLOW}저장소가 이미 존재하거나 생성 실패${NC}"
    echo "기존 저장소를 사용하시겠습니까?"
    read -p "GitHub 저장소 URL 입력: " REPO_URL
    
    if [ ! -z "$REPO_URL" ]; then
        # 기존 remote 제거
        git remote remove origin 2>/dev/null || true
        # 새 remote 추가
        git remote add origin "$REPO_URL"
        echo -e "${GREEN}✓ Remote 설정 완료${NC}"
        
        # 푸시
        echo -e "${YELLOW}코드 푸시 중...${NC}"
        git push -u origin main --force
        echo -e "${GREEN}✓ 푸시 완료${NC}"
    else
        echo -e "${RED}저장소 URL이 제공되지 않았습니다.${NC}"
        exit 1
    fi
fi

# 저장소 정보 저장
echo "$REPO_URL" > .github-repo-url
echo -e "${GREEN}✓ 저장소 URL: $REPO_URL${NC}"

# GitHub Actions secrets 설정
echo -e "${YELLOW}[4/5] GitHub Secrets 설정...${NC}"
echo "환경 변수를 GitHub Secrets에 추가하시겠습니까? (CI/CD용)"
read -p "설정하시겠습니까? (y/n, 기본: y): " SETUP_SECRETS
SETUP_SECRETS=${SETUP_SECRETS:-y}

if [ "$SETUP_SECRETS" = "y" ] || [ "$SETUP_SECRETS" = "Y" ]; then
    if [ -f .env ]; then
        echo -e "${YELLOW}GitHub Secrets 설정 중...${NC}"
        
        # .env 파일에서 변수 읽기
        if [ -f .env ]; then
            # VITE_GEMINI_API_KEY
            GEMINI_KEY=$(grep "^VITE_GEMINI_API_KEY=" .env | cut -d '=' -f2)
            if [ ! -z "$GEMINI_KEY" ]; then
                gh secret set VITE_GEMINI_API_KEY --body "$GEMINI_KEY" -R "$GH_USER/$REPO_NAME" 2>/dev/null && \
                echo -e "${GREEN}✓ VITE_GEMINI_API_KEY 설정${NC}" || \
                echo -e "${YELLOW}! VITE_GEMINI_API_KEY 설정 실패 (수동 설정 필요)${NC}"
            fi
            
            # VITE_SUPABASE_URL
            SUPABASE_URL=$(grep "^VITE_SUPABASE_URL=" .env | cut -d '=' -f2)
            if [ ! -z "$SUPABASE_URL" ]; then
                gh secret set VITE_SUPABASE_URL --body "$SUPABASE_URL" -R "$GH_USER/$REPO_NAME" 2>/dev/null && \
                echo -e "${GREEN}✓ VITE_SUPABASE_URL 설정${NC}" || \
                echo -e "${YELLOW}! VITE_SUPABASE_URL 설정 실패 (수동 설정 필요)${NC}"
            fi
            
            # VITE_SUPABASE_ANON_KEY
            SUPABASE_KEY=$(grep "^VITE_SUPABASE_ANON_KEY=" .env | cut -d '=' -f2)
            if [ ! -z "$SUPABASE_KEY" ]; then
                gh secret set VITE_SUPABASE_ANON_KEY --body "$SUPABASE_KEY" -R "$GH_USER/$REPO_NAME" 2>/dev/null && \
                echo -e "${GREEN}✓ VITE_SUPABASE_ANON_KEY 설정${NC}" || \
                echo -e "${YELLOW}! VITE_SUPABASE_ANON_KEY 설정 실패 (수동 설정 필요)${NC}"
            fi
        fi
    else
        echo -e "${YELLOW}.env 파일이 없습니다. 나중에 수동으로 설정하세요.${NC}"
    fi
fi

# 저장소 설정
echo -e "${YELLOW}[5/5] 저장소 설정 업데이트...${NC}"

# GitHub Pages 활성화 (선택사항)
# gh repo edit --enable-pages --pages-branch main --pages-path dist 2>/dev/null || true

# 기본 브랜치 보호 (선택사항)
# gh api repos/$GH_USER/$REPO_NAME/branches/main/protection --method PUT 2>/dev/null || true

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}      설정 완료! 🎉${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${BLUE}저장소 URL:${NC} $REPO_URL"
echo ""
echo -e "${YELLOW}다음 단계:${NC}"
echo ""
echo "1. PaaS 플랫폼 연결:"
echo "   - Render: https://render.com/deploy"
echo "   - Netlify: https://app.netlify.com/start"
echo "   - Vercel: https://vercel.com/new"
echo ""
echo "2. GitHub 저장소 선택: $REPO_URL"
echo ""
echo "3. 자동 배포 시작:"
echo -e "   ${GREEN}./watch-git-push.sh main${NC}"
echo ""
echo -e "${MAGENTA}저장소 바로가기:${NC}"
echo -e "${BLUE}$REPO_URL${NC}"
echo ""

# 브라우저에서 저장소 열기 (선택사항)
read -p "브라우저에서 저장소를 열까요? (y/n): " OPEN_BROWSER
if [ "$OPEN_BROWSER" = "y" ] || [ "$OPEN_BROWSER" = "Y" ]; then
    if command -v xdg-open &> /dev/null; then
        xdg-open "$REPO_URL"
    elif command -v open &> /dev/null; then
        open "$REPO_URL"
    else
        echo "브라우저를 자동으로 열 수 없습니다. URL을 복사하여 접속하세요."
    fi
fi
#!/bin/bash

# Content Engine Pro - PaaS 배포 설정 스크립트

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Content Engine Pro - Deploy Setup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 1. 의존성 확인 및 설치
echo -e "${YELLOW}[1/6] Checking dependencies...${NC}"
if ! command -v git &> /dev/null; then
    echo -e "${RED}Git not found. Installing...${NC}"
    sudo apt update && sudo apt install -y git
fi

if ! command -v inotifywait &> /dev/null; then
    echo -e "${YELLOW}Installing inotify-tools...${NC}"
    sudo apt update && sudo apt install -y inotify-tools
fi

if ! command -v node &> /dev/null; then
    echo -e "${RED}Node.js not found. Please install Node.js 18+ first.${NC}"
    echo "Visit: https://nodejs.org"
    exit 1
fi

echo -e "${GREEN}✓ Dependencies ready${NC}"

# 2. Git 설정
echo -e "${YELLOW}[2/6] Setting up Git...${NC}"
if [ ! -d .git ]; then
    git init
    git branch -M main
    echo -e "${GREEN}✓ Git initialized${NC}"
else
    echo -e "${GREEN}✓ Git already initialized${NC}"
fi

# 3. 환경 변수 설정
echo -e "${YELLOW}[3/6] Setting up environment variables...${NC}"
if [ ! -f .env ]; then
    cp .env.example .env
    echo -e "${MAGENTA}Please edit .env file with your API keys:${NC}"
    echo "  - VITE_GEMINI_API_KEY"
    echo "  - VITE_SUPABASE_URL"
    echo "  - VITE_SUPABASE_ANON_KEY"
    echo ""
    read -p "Press Enter after editing .env file..."
else
    echo -e "${GREEN}✓ .env file exists${NC}"
fi

# 4. 원격 저장소 설정
echo -e "${YELLOW}[4/6] Setting up remote repository...${NC}"
if ! git remote | grep -q origin; then
    echo -e "${MAGENTA}Enter your GitHub repository URL:${NC}"
    echo "Example: https://github.com/username/content-engine-pro.git"
    read -p "Repository URL: " REPO_URL
    
    if [ ! -z "$REPO_URL" ]; then
        git remote add origin "$REPO_URL"
        echo -e "${GREEN}✓ Remote repository added${NC}"
    else
        echo -e "${RED}No repository URL provided. Skipping...${NC}"
    fi
else
    CURRENT_REMOTE=$(git remote get-url origin)
    echo -e "${GREEN}✓ Remote already set: $CURRENT_REMOTE${NC}"
fi

# 5. PaaS 플랫폼 선택
echo -e "${YELLOW}[5/6] Select your PaaS platform:${NC}"
echo "1) Render (Recommended)"
echo "2) Netlify"
echo "3) Vercel"
echo "4) Railway"
echo "5) Koyeb"
echo "6) Skip"
read -p "Choice (1-6): " PLATFORM_CHOICE

case $PLATFORM_CHOICE in
    1)
        PLATFORM="Render"
        DEPLOY_URL="https://your-app.onrender.com"
        echo -e "${GREEN}Selected: Render${NC}"
        echo "Next steps:"
        echo "1. Go to https://render.com"
        echo "2. Create new Static Site"
        echo "3. Connect your GitHub repo"
        echo "4. Use these settings:"
        echo "   - Build Command: npm install && npm run build"
        echo "   - Publish Directory: dist"
        ;;
    2)
        PLATFORM="Netlify"
        DEPLOY_URL="https://your-app.netlify.app"
        echo -e "${GREEN}Selected: Netlify${NC}"
        echo "Next steps:"
        echo "1. Go to https://netlify.com"
        echo "2. Import existing project from Git"
        echo "3. Settings will be auto-detected from netlify.toml"
        ;;
    3)
        PLATFORM="Vercel"
        DEPLOY_URL="https://your-app.vercel.app"
        echo -e "${GREEN}Selected: Vercel${NC}"
        echo "Next steps:"
        echo "1. Go to https://vercel.com"
        echo "2. Import Git repository"
        echo "3. Settings will be auto-detected from vercel.json"
        ;;
    4)
        PLATFORM="Railway"
        DEPLOY_URL="https://your-app.up.railway.app"
        echo -e "${GREEN}Selected: Railway${NC}"
        echo "Next steps:"
        echo "1. Go to https://railway.app"
        echo "2. New Project → Deploy from GitHub"
        echo "3. Settings will be auto-detected from railway.json"
        ;;
    5)
        PLATFORM="Koyeb"
        DEPLOY_URL="https://your-app.koyeb.app"
        echo -e "${GREEN}Selected: Koyeb${NC}"
        echo "Next steps:"
        echo "1. Go to https://koyeb.com"
        echo "2. Create App → GitHub"
        echo "3. Use build command: npm install && npm run build"
        ;;
    *)
        echo -e "${YELLOW}Skipping platform selection${NC}"
        ;;
esac

if [ ! -z "$PLATFORM" ]; then
    echo "$DEPLOY_URL" > .deploy-url
    echo -e "${GREEN}✓ Deploy URL saved${NC}"
fi

# 6. 초기 커밋 및 푸시
echo -e "${YELLOW}[6/6] Creating initial commit...${NC}"
git add -A
if git diff --cached --quiet; then
    echo -e "${YELLOW}No changes to commit${NC}"
else
    git commit -m "Initial deployment setup"
    echo -e "${GREEN}✓ Initial commit created${NC}"
fi

if git remote | grep -q origin; then
    echo -e "${YELLOW}Pushing to remote repository...${NC}"
    if git push -u origin main 2>/dev/null; then
        echo -e "${GREEN}✓ Pushed to remote repository${NC}"
    else
        echo -e "${YELLOW}Could not push. You may need to pull first or force push.${NC}"
        echo "Try: git pull origin main --rebase"
        echo "Or:  git push --force origin main (careful!)"
    fi
fi

# 완료
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}       Setup Complete! 🎉${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${BLUE}To start auto-deployment:${NC}"
echo -e "${YELLOW}./watch-git-push.sh main${NC}"
echo ""
echo -e "${BLUE}To run in background:${NC}"
echo -e "${YELLOW}nohup ./watch-git-push.sh main > watch.log 2>&1 &${NC}"
echo ""
if [ ! -z "$PLATFORM" ]; then
    echo -e "${BLUE}Your app will be deployed to:${NC}"
    echo -e "${GREEN}$DEPLOY_URL${NC}"
    echo ""
fi
echo -e "${MAGENTA}Don't forget to:${NC}"
echo "1. Complete PaaS platform setup"
echo "2. Add environment variables in PaaS dashboard"
echo "3. Verify first deployment"
echo ""
echo -e "${GREEN}Happy deploying! 🚀${NC}"
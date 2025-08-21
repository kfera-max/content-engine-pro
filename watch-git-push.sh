#!/usr/bin/env bash
set -euo pipefail

# 설정
BRANCH="${1:-main}"
DEBOUNCE=2
IGNORE_PATTERNS=(
  "node_modules"
  ".git"
  "dist"
  "build"
  ".env*"
  "*.log"
  ".DS_Store"
  "*.swp"
  "*.swo"
)

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}[watch] Git Auto-Push Watcher Started${NC}"
echo -e "${YELLOW}[watch] Watching current directory and pushing to branch: $BRANCH${NC}"
echo -e "${YELLOW}[watch] Debounce time: ${DEBOUNCE}s${NC}"

# inotify-tools 설치 확인
if ! command -v inotifywait &> /dev/null; then
    echo -e "${RED}[error] inotifywait not found. Installing...${NC}"
    sudo apt update && sudo apt install -y inotify-tools
fi

# Git 초기화 확인
if [ ! -d .git ]; then
    echo -e "${YELLOW}[init] Initializing git repository...${NC}"
    git init
    git branch -M "$BRANCH"
fi

# 원격 저장소 확인
if ! git remote | grep -q origin; then
    echo -e "${RED}[error] No remote origin found.${NC}"
    echo "Please add a remote repository:"
    echo "  git remote add origin <your-repo-url>"
    exit 1
fi

# .gitignore 생성/업데이트
if [ ! -f .gitignore ]; then
    echo -e "${YELLOW}[init] Creating .gitignore...${NC}"
    cat > .gitignore << 'EOF'
# Dependencies
node_modules/
.pnp
.pnp.js

# Testing
coverage/

# Production
build/
dist/

# Misc
.DS_Store
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*
.pnpm-debug.log*

# Editor
.vscode/
.idea/
*.swp
*.swo
*~

# OS
Thumbs.db

# Temporary
*.tmp
*.temp
EOF
fi

# 초기 커밋 (필요한 경우)
if [ -z "$(git log --oneline -1 2>/dev/null)" ]; then
    echo -e "${YELLOW}[init] Creating initial commit...${NC}"
    git add -A
    git commit -m "Initial commit"
    git push -u origin "$BRANCH" || true
fi

# 무시 패턴 생성
EXCLUDE_ARGS=""
for pattern in "${IGNORE_PATTERNS[@]}"; do
    EXCLUDE_ARGS="$EXCLUDE_ARGS --exclude $pattern"
done

# 메인 워치 루프
echo -e "${GREEN}[watch] Starting file watcher...${NC}"
echo "Press Ctrl+C to stop"

while true; do
    # 파일 변경 감지
    inotifywait -r -e modify,create,delete,move \
        --exclude '\.git|node_modules|dist|build|\.env' \
        . >/dev/null 2>&1 || true
    
    # 디바운스
    sleep "$DEBOUNCE"
    
    # Git 상태 확인
    if git diff --quiet && git diff --cached --quiet; then
        echo -e "${BLUE}[watch] No changes detected${NC}"
        continue
    fi
    
    # 변경사항 추가
    echo -e "${YELLOW}[watch] Changes detected, preparing commit...${NC}"
    git add -A || true
    
    # 변경사항 다시 확인
    if git diff --cached --quiet; then
        echo -e "${BLUE}[watch] No staged changes${NC}"
        continue
    fi
    
    # 변경된 파일 목록
    echo -e "${BLUE}[watch] Changed files:${NC}"
    git diff --cached --name-status | head -10
    
    # 커밋 메시지 생성
    TIMESTAMP=$(date +'%Y-%m-%d %H:%M:%S')
    FILE_COUNT=$(git diff --cached --numstat | wc -l)
    MSG="auto: $TIMESTAMP ($FILE_COUNT files)"
    
    # 커밋
    git commit -m "$MSG" || true
    
    # 푸시
    echo -e "${YELLOW}[watch] Pushing to origin/$BRANCH...${NC}"
    if git push origin "$BRANCH" 2>&1; then
        echo -e "${GREEN}[watch] ✓ Pushed successfully at $(date +'%H:%M:%S')${NC}"
        
        # PaaS 배포 URL 표시 (설정된 경우)
        if [ -f .deploy-url ]; then
            URL=$(cat .deploy-url)
            echo -e "${GREEN}[watch] 🌐 Deployment will be available at: $URL${NC}"
        fi
    else
        echo -e "${RED}[watch] ✗ Push failed, will retry next change${NC}"
    fi
    
    echo "---"
done
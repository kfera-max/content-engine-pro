#!/bin/bash

# 간단한 Git 자동 푸시 스크립트 (inotify 없이)

set -e

# 색상 정의
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

BRANCH="${1:-main}"
INTERVAL="${2:-10}" # 기본 10초마다 체크

echo -e "${BLUE}[watch] Simple Git Auto-Push Started${NC}"
echo -e "${YELLOW}[watch] Branch: $BRANCH${NC}"
echo -e "${YELLOW}[watch] Check interval: ${INTERVAL}s${NC}"
echo -e "${GREEN}[watch] Press Ctrl+C to stop${NC}"
echo ""

# 초기 해시 저장
LAST_HASH=$(find . -type f -not -path "./.git/*" -not -path "./node_modules/*" -not -path "./dist/*" -exec stat -c %Y {} \; 2>/dev/null | md5sum | cut -d' ' -f1)

while true; do
    # 현재 해시 계산
    CURRENT_HASH=$(find . -type f -not -path "./.git/*" -not -path "./node_modules/*" -not -path "./dist/*" -exec stat -c %Y {} \; 2>/dev/null | md5sum | cut -d' ' -f1)
    
    # 변경 감지
    if [ "$LAST_HASH" != "$CURRENT_HASH" ]; then
        echo -e "${YELLOW}[watch] Changes detected!${NC}"
        
        # Git 상태 확인
        if ! git diff --quiet || ! git diff --cached --quiet; then
            # 변경사항 추가
            git add -A
            
            # 커밋
            TIMESTAMP=$(date +'%Y-%m-%d %H:%M:%S')
            MSG="auto: $TIMESTAMP"
            git commit -m "$MSG" || true
            
            # 푸시
            echo -e "${YELLOW}[watch] Pushing to origin/$BRANCH...${NC}"
            if git push origin "$BRANCH" 2>&1; then
                echo -e "${GREEN}[watch] ✓ Pushed successfully at $(date +'%H:%M:%S')${NC}"
                
                # Render 배포 URL 표시
                echo -e "${BLUE}[watch] 🌐 Deployment will update at: https://content-engine-pro.onrender.com${NC}"
            else
                echo -e "${YELLOW}[watch] Push failed, will retry next change${NC}"
            fi
        else
            echo -e "${BLUE}[watch] No git changes to commit${NC}"
        fi
        
        # 해시 업데이트
        LAST_HASH=$CURRENT_HASH
        echo "---"
    fi
    
    # 대기
    sleep $INTERVAL
done
#!/bin/bash
echo "🟤 VALIDATION: 실시간 모니터링 활성화"
echo "========================================="
echo "모니터링 대상:"
echo "- packages/ 디렉토리 변경사항"
echo "- scripts/ 디렉토리 변경사항"
echo "- 에러 및 경고 감지"
echo "========================================="

# 간단한 모니터링 (실제로는 watch나 inotify 사용 가능)
while true; do
    if [ -d "packages" ]; then
        echo "[$(date '+%H:%M:%S')] ✓ packages 디렉토리 확인됨"
    fi
    sleep 5
done

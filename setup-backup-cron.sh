#!/bin/bash

################################################################################
# Cron 백업 자동화 설정 스크립트
# 작성일: 2025-08-22
# 설명: 백업 스크립트를 cron에 등록하여 자동 실행되도록 설정
################################################################################

SCRIPT_DIR="/home/egskin/my-project/content-engine-pro"
BACKUP_SCRIPT="$SCRIPT_DIR/backup.sh"

echo "======================================"
echo "백업 자동화 설정 (Cron)"
echo "======================================"
echo ""

# 스크립트 실행 권한 부여
chmod +x "$BACKUP_SCRIPT"
echo "✓ 백업 스크립트 실행 권한 설정 완료"

# 현재 crontab 백업
crontab -l > /tmp/current_cron 2>/dev/null

echo ""
echo "백업 스케줄 선택:"
echo "1) 매일 새벽 2시 (권장)"
echo "2) 6시간마다"
echo "3) 12시간마다"
echo "4) 매일 자정"
echo "5) 사용자 정의"
echo ""
read -p "선택 (1-5): " choice

case $choice in
    1)
        CRON_SCHEDULE="0 2 * * *"
        SCHEDULE_DESC="매일 새벽 2시"
        ;;
    2)
        CRON_SCHEDULE="0 */6 * * *"
        SCHEDULE_DESC="6시간마다"
        ;;
    3)
        CRON_SCHEDULE="0 */12 * * *"
        SCHEDULE_DESC="12시간마다"
        ;;
    4)
        CRON_SCHEDULE="0 0 * * *"
        SCHEDULE_DESC="매일 자정"
        ;;
    5)
        echo "Cron 표현식 입력 (예: 0 2 * * *):"
        read CRON_SCHEDULE
        SCHEDULE_DESC="사용자 정의"
        ;;
    *)
        echo "잘못된 선택. 기본값(매일 새벽 2시) 사용"
        CRON_SCHEDULE="0 2 * * *"
        SCHEDULE_DESC="매일 새벽 2시"
        ;;
esac

# 기존 백업 cron 제거 (중복 방지)
grep -v "$BACKUP_SCRIPT" /tmp/current_cron > /tmp/new_cron 2>/dev/null

# 새 cron 작업 추가
echo "# Content Engine Pro 자동 백업 ($SCHEDULE_DESC)" >> /tmp/new_cron
echo "$CRON_SCHEDULE $BACKUP_SCRIPT" >> /tmp/new_cron

# Crontab 업데이트
crontab /tmp/new_cron

echo ""
echo "✓ Cron 설정 완료: $SCHEDULE_DESC"
echo ""
echo "현재 설정된 Cron 작업:"
echo "------------------------"
crontab -l | grep -A 1 "Content Engine Pro"

echo ""
echo "======================================"
echo "추가 옵션:"
echo "======================================"
echo ""
echo "1. 백업 즉시 실행 (테스트)"
echo "   $BACKUP_SCRIPT"
echo ""
echo "2. Cron 작업 확인"
echo "   crontab -l"
echo ""
echo "3. Cron 작업 편집"
echo "   crontab -e"
echo ""
echo "4. 백업 로그 확인"
echo "   tail -f /home/egskin/backups/logs/backup_$(date +%Y-%m-%d).log"
echo ""
echo "5. Cron 작업 제거"
echo "   crontab -l | grep -v '$BACKUP_SCRIPT' | crontab -"
echo ""

# 임시 파일 정리
rm -f /tmp/current_cron /tmp/new_cron

echo "설정 완료!"
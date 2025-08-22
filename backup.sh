#!/bin/bash

################################################################################
# Content Engine Pro - 통합 백업 시스템
# 작성일: 2025-08-22
# 설명: Git, 데이터베이스, 파일 백업을 자동화하는 스크립트
################################################################################

# 설정 변수
PROJECT_DIR="/home/egskin/my-project/content-engine-pro"
BACKUP_DIR="/home/egskin/backups"
LOG_DIR="$BACKUP_DIR/logs"
DB_BACKUP_DIR="$BACKUP_DIR/database"
FILES_BACKUP_DIR="$BACKUP_DIR/files"
DATE=$(date '+%Y-%m-%d')
DATETIME=$(date '+%Y-%m-%d_%H-%M-%S')
LOG_FILE="$LOG_DIR/backup_$DATE.log"

# 색상 코드
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 백업 디렉토리 생성
mkdir -p "$LOG_DIR" "$DB_BACKUP_DIR" "$FILES_BACKUP_DIR"

# 로그 함수
log_message() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

log_success() {
    echo -e "${GREEN}✓${NC} $1" | tee -a "$LOG_FILE"
}

log_error() {
    echo -e "${RED}✗${NC} $1" | tee -a "$LOG_FILE"
}

log_warning() {
    echo -e "${YELLOW}⚠${NC} $1" | tee -a "$LOG_FILE"
}

# 백업 시작
log_message "========================================="
log_message "백업 시작: $DATETIME"
log_message "========================================="

################################################################################
# 1. Git 백업 (코드 및 설정 파일)
################################################################################
log_message ""
log_message "[ Git 백업 시작 ]"
cd "$PROJECT_DIR" || exit 1

# Git 상태 확인
if [ -d ".git" ]; then
    # 변경사항 확인
    if [[ -n $(git status -s) ]]; then
        log_message "변경된 파일 발견. 커밋 진행..."
        
        # 모든 파일 추가
        git add -A
        
        # 커밋 메시지 생성
        COMMIT_MSG="auto backup: $DATETIME"
        git commit -m "$COMMIT_MSG" >> "$LOG_FILE" 2>&1
        
        if [ $? -eq 0 ]; then
            log_success "Git 커밋 성공"
            
            # GitHub로 푸시
            git push origin main >> "$LOG_FILE" 2>&1
            if [ $? -eq 0 ]; then
                log_success "GitHub 푸시 성공"
            else
                log_error "GitHub 푸시 실패"
            fi
        else
            log_warning "커밋할 변경사항 없음"
        fi
    else
        log_message "변경사항 없음. 스킵..."
    fi
else
    log_error "Git 저장소가 아님"
fi

################################################################################
# 2. 데이터베이스 백업 (PostgreSQL)
################################################################################
log_message ""
log_message "[ 데이터베이스 백업 시작 ]"

# PostgreSQL 실행 여부 확인
if command -v psql &> /dev/null; then
    # 데이터베이스 목록 가져오기 (시스템 DB 제외)
    DBS=$(psql -U postgres -t -c "SELECT datname FROM pg_database WHERE datistemplate = false AND datname NOT IN ('postgres');")
    
    if [ -n "$DBS" ]; then
        for DB in $DBS; do
            DB_NAME=$(echo $DB | xargs)  # 공백 제거
            if [ -n "$DB_NAME" ]; then
                BACKUP_FILE="$DB_BACKUP_DIR/${DB_NAME}_${DATETIME}.sql"
                log_message "데이터베이스 백업: $DB_NAME"
                
                pg_dump -U postgres "$DB_NAME" > "$BACKUP_FILE" 2>> "$LOG_FILE"
                
                if [ $? -eq 0 ]; then
                    # 압축
                    gzip "$BACKUP_FILE"
                    log_success "$DB_NAME 백업 완료 ($(du -h ${BACKUP_FILE}.gz | cut -f1))"
                else
                    log_error "$DB_NAME 백업 실패"
                fi
            fi
        done
        
        # 오래된 백업 삭제 (30일 이상)
        find "$DB_BACKUP_DIR" -name "*.sql.gz" -mtime +30 -delete
        log_message "30일 이상 된 DB 백업 파일 삭제"
    else
        log_warning "백업할 데이터베이스 없음"
    fi
else
    log_warning "PostgreSQL이 설치되지 않음. DB 백업 스킵..."
fi

################################################################################
# 3. 중요 파일 백업 (환경 설정, 업로드 파일 등)
################################################################################
log_message ""
log_message "[ 파일 백업 시작 ]"

# 백업할 디렉토리 목록
BACKUP_DIRS=(
    "$PROJECT_DIR/.env*"
    "$PROJECT_DIR/public/uploads"
    "$PROJECT_DIR/storage"
    "$HOME/.claude"
)

for DIR in "${BACKUP_DIRS[@]}"; do
    if [ -e "$DIR" ]; then
        BASE_NAME=$(basename "$DIR")
        TAR_FILE="$FILES_BACKUP_DIR/${BASE_NAME}_${DATETIME}.tar.gz"
        
        log_message "파일 백업: $DIR"
        tar -czf "$TAR_FILE" "$DIR" 2>> "$LOG_FILE"
        
        if [ $? -eq 0 ]; then
            log_success "$BASE_NAME 백업 완료 ($(du -h $TAR_FILE | cut -f1))"
        else
            log_error "$BASE_NAME 백업 실패"
        fi
    fi
done

# 오래된 파일 백업 삭제 (30일 이상)
find "$FILES_BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete
log_message "30일 이상 된 파일 백업 삭제"

################################################################################
# 4. 백업 상태 리포트
################################################################################
log_message ""
log_message "[ 백업 상태 리포트 ]"

# 디스크 사용량 확인
DISK_USAGE=$(df -h "$BACKUP_DIR" | awk 'NR==2 {print $5}')
log_message "백업 디렉토리 디스크 사용률: $DISK_USAGE"

# 백업 파일 크기
DB_SIZE=$(du -sh "$DB_BACKUP_DIR" 2>/dev/null | cut -f1)
FILES_SIZE=$(du -sh "$FILES_BACKUP_DIR" 2>/dev/null | cut -f1)
log_message "DB 백업 크기: ${DB_SIZE:-0}"
log_message "파일 백업 크기: ${FILES_SIZE:-0}"

# 최근 백업 파일 목록
log_message ""
log_message "최근 백업 파일 (최근 5개):"
ls -lht "$DB_BACKUP_DIR" 2>/dev/null | head -6 | tail -5 >> "$LOG_FILE"
ls -lht "$FILES_BACKUP_DIR" 2>/dev/null | head -6 | tail -5 >> "$LOG_FILE"

################################################################################
# 5. 백업 완료
################################################################################
log_message ""
log_message "========================================="
log_success "백업 완료: $(date '+%Y-%m-%d %H:%M:%S')"
log_message "========================================="

# 이메일 알림 (옵션)
# echo "백업 완료: $DATETIME" | mail -s "Content Engine Pro 백업 완료" admin@example.com

exit 0
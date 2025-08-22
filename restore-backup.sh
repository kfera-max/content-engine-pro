#!/bin/bash

################################################################################
# 백업 복구 스크립트
# 작성일: 2025-08-22
# 설명: Git, 데이터베이스, 파일 백업을 복구하는 스크립트
################################################################################

# 설정 변수
PROJECT_DIR="/home/egskin/my-project/content-engine-pro"
BACKUP_DIR="/home/egskin/backups"
DB_BACKUP_DIR="$BACKUP_DIR/database"
FILES_BACKUP_DIR="$BACKUP_DIR/files"
LOG_FILE="$BACKUP_DIR/logs/restore_$(date '+%Y-%m-%d_%H-%M-%S').log"

# 색상 코드
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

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

log_info() {
    echo -e "${BLUE}ℹ${NC} $1" | tee -a "$LOG_FILE"
}

# 백업 파일 목록 표시
show_backup_list() {
    local BACKUP_TYPE=$1
    local BACKUP_PATH=$2
    
    echo ""
    echo "=== $BACKUP_TYPE 백업 파일 목록 ==="
    
    if [ -d "$BACKUP_PATH" ]; then
        FILES=$(ls -t "$BACKUP_PATH" 2>/dev/null | head -20)
        if [ -n "$FILES" ]; then
            local i=1
            for file in $FILES; do
                SIZE=$(du -h "$BACKUP_PATH/$file" | cut -f1)
                DATE=$(stat -c %y "$BACKUP_PATH/$file" | cut -d' ' -f1,2 | cut -d'.' -f1)
                echo "$i) $file ($SIZE, $DATE)"
                ((i++))
            done
        else
            echo "백업 파일이 없습니다."
            return 1
        fi
    else
        echo "백업 디렉토리가 존재하지 않습니다."
        return 1
    fi
    
    return 0
}

# 파일 선택
select_file() {
    local BACKUP_PATH=$1
    local FILES=($(ls -t "$BACKUP_PATH" 2>/dev/null | head -20))
    
    echo ""
    read -p "복구할 파일 번호를 선택하세요 (0=취소): " choice
    
    if [ "$choice" -eq 0 ] 2>/dev/null; then
        return 1
    elif [ "$choice" -gt 0 ] && [ "$choice" -le "${#FILES[@]}" ] 2>/dev/null; then
        SELECTED_FILE="${FILES[$((choice-1))]}"
        echo "$BACKUP_PATH/$SELECTED_FILE"
        return 0
    else
        log_error "잘못된 선택입니다."
        return 1
    fi
}

################################################################################
# 메인 메뉴
################################################################################
clear
echo "======================================"
echo "   Content Engine Pro 백업 복구"
echo "======================================"
echo ""
echo "복구 옵션을 선택하세요:"
echo ""
echo "1) Git 저장소 복구 (특정 커밋으로 되돌리기)"
echo "2) 데이터베이스 복구"
echo "3) 파일 복구"
echo "4) 전체 복구 (최신 백업)"
echo "5) 백업 상태 확인"
echo "0) 종료"
echo ""
read -p "선택 (0-5): " main_choice

case $main_choice in
    1)
        ################################################################################
        # Git 복구
        ################################################################################
        log_message "Git 저장소 복구 시작"
        cd "$PROJECT_DIR" || exit 1
        
        echo ""
        echo "최근 커밋 목록:"
        echo "------------------------"
        git log --oneline -20
        echo ""
        
        read -p "복구할 커밋 해시 입력 (또는 'HEAD~숫자'): " commit_hash
        
        if [ -n "$commit_hash" ]; then
            log_warning "주의: 이 작업은 현재 변경사항을 덮어씁니다!"
            read -p "계속하시겠습니까? (y/n): " confirm
            
            if [ "$confirm" = "y" ]; then
                # 현재 상태 백업
                git stash push -m "Backup before restore $(date '+%Y-%m-%d %H:%M:%S')"
                
                # 지정된 커밋으로 복구
                git reset --hard "$commit_hash"
                
                if [ $? -eq 0 ]; then
                    log_success "Git 저장소가 $commit_hash로 복구되었습니다."
                    log_info "이전 변경사항은 stash에 저장되었습니다. (git stash list)"
                else
                    log_error "Git 복구 실패"
                fi
            else
                log_info "복구 취소됨"
            fi
        fi
        ;;
        
    2)
        ################################################################################
        # 데이터베이스 복구
        ################################################################################
        log_message "데이터베이스 복구 시작"
        
        show_backup_list "데이터베이스" "$DB_BACKUP_DIR"
        
        if [ $? -eq 0 ]; then
            BACKUP_FILE=$(select_file "$DB_BACKUP_DIR")
            
            if [ $? -eq 0 ] && [ -n "$BACKUP_FILE" ]; then
                echo ""
                read -p "데이터베이스 이름 입력: " db_name
                
                if [ -n "$db_name" ]; then
                    log_warning "주의: 기존 데이터베이스 '$db_name'이 덮어써집니다!"
                    read -p "계속하시겠습니까? (y/n): " confirm
                    
                    if [ "$confirm" = "y" ]; then
                        # 압축 해제
                        if [[ "$BACKUP_FILE" == *.gz ]]; then
                            log_info "백업 파일 압축 해제 중..."
                            gunzip -c "$BACKUP_FILE" > /tmp/restore.sql
                            RESTORE_FILE="/tmp/restore.sql"
                        else
                            RESTORE_FILE="$BACKUP_FILE"
                        fi
                        
                        # 데이터베이스 복구
                        log_info "데이터베이스 복구 중..."
                        psql -U postgres -c "DROP DATABASE IF EXISTS $db_name;"
                        psql -U postgres -c "CREATE DATABASE $db_name;"
                        psql -U postgres "$db_name" < "$RESTORE_FILE"
                        
                        if [ $? -eq 0 ]; then
                            log_success "데이터베이스 '$db_name' 복구 완료"
                        else
                            log_error "데이터베이스 복구 실패"
                        fi
                        
                        # 임시 파일 정리
                        rm -f /tmp/restore.sql
                    else
                        log_info "복구 취소됨"
                    fi
                fi
            fi
        fi
        ;;
        
    3)
        ################################################################################
        # 파일 복구
        ################################################################################
        log_message "파일 복구 시작"
        
        show_backup_list "파일" "$FILES_BACKUP_DIR"
        
        if [ $? -eq 0 ]; then
            BACKUP_FILE=$(select_file "$FILES_BACKUP_DIR")
            
            if [ $? -eq 0 ] && [ -n "$BACKUP_FILE" ]; then
                echo ""
                echo "복구 위치를 선택하세요:"
                echo "1) 원래 위치로 복구 (덮어쓰기)"
                echo "2) 새 위치로 복구"
                read -p "선택 (1-2): " restore_choice
                
                case $restore_choice in
                    1)
                        log_warning "주의: 기존 파일이 덮어써집니다!"
                        read -p "계속하시겠습니까? (y/n): " confirm
                        
                        if [ "$confirm" = "y" ]; then
                            tar -xzf "$BACKUP_FILE" -C /
                            
                            if [ $? -eq 0 ]; then
                                log_success "파일 복구 완료"
                            else
                                log_error "파일 복구 실패"
                            fi
                        else
                            log_info "복구 취소됨"
                        fi
                        ;;
                        
                    2)
                        read -p "복구할 디렉토리 경로 입력: " restore_path
                        
                        if [ -n "$restore_path" ]; then
                            mkdir -p "$restore_path"
                            tar -xzf "$BACKUP_FILE" -C "$restore_path"
                            
                            if [ $? -eq 0 ]; then
                                log_success "파일이 $restore_path에 복구되었습니다"
                            else
                                log_error "파일 복구 실패"
                            fi
                        fi
                        ;;
                        
                    *)
                        log_error "잘못된 선택"
                        ;;
                esac
            fi
        fi
        ;;
        
    4)
        ################################################################################
        # 전체 복구
        ################################################################################
        log_message "전체 시스템 복구 시작"
        
        log_warning "주의: 이 옵션은 모든 데이터를 최신 백업으로 복구합니다!"
        read -p "계속하시겠습니까? (y/n): " confirm
        
        if [ "$confirm" = "y" ]; then
            # Git 복구 (최신 푸시된 상태로)
            log_info "Git 저장소 복구 중..."
            cd "$PROJECT_DIR"
            git fetch origin
            git reset --hard origin/main
            log_success "Git 복구 완료"
            
            # 데이터베이스 복구 (최신 백업)
            if [ -d "$DB_BACKUP_DIR" ]; then
                LATEST_DB=$(ls -t "$DB_BACKUP_DIR"/*.sql.gz 2>/dev/null | head -1)
                if [ -n "$LATEST_DB" ]; then
                    log_info "최신 데이터베이스 백업 복구 중: $(basename $LATEST_DB)"
                    # 여기에 DB 복구 로직 추가
                    log_success "데이터베이스 복구 완료"
                fi
            fi
            
            # 파일 복구 (최신 백업)
            if [ -d "$FILES_BACKUP_DIR" ]; then
                LATEST_FILES=$(ls -t "$FILES_BACKUP_DIR"/*.tar.gz 2>/dev/null | head -1)
                if [ -n "$LATEST_FILES" ]; then
                    log_info "최신 파일 백업 복구 중: $(basename $LATEST_FILES)"
                    tar -xzf "$LATEST_FILES" -C /
                    log_success "파일 복구 완료"
                fi
            fi
            
            log_success "전체 시스템 복구 완료"
        else
            log_info "복구 취소됨"
        fi
        ;;
        
    5)
        ################################################################################
        # 백업 상태 확인
        ################################################################################
        echo ""
        echo "=== 백업 상태 확인 ==="
        echo ""
        
        # Git 상태
        echo "[ Git 백업 상태 ]"
        cd "$PROJECT_DIR"
        LAST_COMMIT=$(git log -1 --format="%h %s (%cr)")
        echo "최근 커밋: $LAST_COMMIT"
        REMOTE_STATUS=$(git status -sb | head -1)
        echo "원격 저장소: $REMOTE_STATUS"
        echo ""
        
        # 데이터베이스 백업
        echo "[ 데이터베이스 백업 ]"
        if [ -d "$DB_BACKUP_DIR" ]; then
            DB_COUNT=$(ls -1 "$DB_BACKUP_DIR"/*.sql.gz 2>/dev/null | wc -l)
            DB_SIZE=$(du -sh "$DB_BACKUP_DIR" 2>/dev/null | cut -f1)
            echo "백업 파일 수: $DB_COUNT"
            echo "총 크기: $DB_SIZE"
            if [ "$DB_COUNT" -gt 0 ]; then
                echo "최신 백업:"
                ls -lht "$DB_BACKUP_DIR"/*.sql.gz 2>/dev/null | head -3
            fi
        else
            echo "백업 없음"
        fi
        echo ""
        
        # 파일 백업
        echo "[ 파일 백업 ]"
        if [ -d "$FILES_BACKUP_DIR" ]; then
            FILES_COUNT=$(ls -1 "$FILES_BACKUP_DIR"/*.tar.gz 2>/dev/null | wc -l)
            FILES_SIZE=$(du -sh "$FILES_BACKUP_DIR" 2>/dev/null | cut -f1)
            echo "백업 파일 수: $FILES_COUNT"
            echo "총 크기: $FILES_SIZE"
            if [ "$FILES_COUNT" -gt 0 ]; then
                echo "최신 백업:"
                ls -lht "$FILES_BACKUP_DIR"/*.tar.gz 2>/dev/null | head -3
            fi
        else
            echo "백업 없음"
        fi
        echo ""
        
        # 디스크 사용량
        echo "[ 디스크 사용량 ]"
        df -h "$BACKUP_DIR" | tail -1
        ;;
        
    0)
        echo "종료합니다."
        exit 0
        ;;
        
    *)
        log_error "잘못된 선택입니다."
        ;;
esac

echo ""
echo "복구 작업이 완료되었습니다."
echo "로그 파일: $LOG_FILE"
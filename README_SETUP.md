# Content Engine Pro - Traefik 설정 가이드

## 🚀 빠른 시작

### 1. 환경 변수 설정
```bash
# .env.example을 복사하여 .env 파일 생성
cp .env.example .env

# .env 파일을 편집하여 Gemini API 키 입력
# VITE_GEMINI_API_KEY=your_actual_api_key_here
```

### 2. hosts 파일 업데이트
```bash
# 프로젝트 루트 디렉토리에서 실행
cd ..
sudo bash setup-hosts.sh
```

### 3. Traefik 네트워크 확인/생성
```bash
# Traefik 네트워크가 없는 경우 생성
docker network create traefik-network 2>/dev/null || true
```

### 4. 애플리케이션 실행
```bash
# Content Engine Pro 디렉토리로 이동
cd content-engine-pro

# Docker Compose로 실행
docker-compose up -d --build
```

### 5. 접속
브라우저에서 http://content.local 접속

## 📋 주요 파일 설명

- **Dockerfile**: Multi-stage 빌드를 사용한 최적화된 프로덕션 이미지
- **docker-compose.yml**: Traefik 라벨과 네트워크 설정
- **.env.example**: 환경 변수 템플릿
- **setup-hosts.sh**: hosts 파일 자동 설정 스크립트

## 🔧 Traefik 설정 상세

### 라우팅 규칙
- 도메인: `content.local`
- HTTP 포트: 80 (Traefik이 자동 라우팅)
- HTTPS 지원: 설정됨 (인증서 필요시 추가 설정)

### 미들웨어
- 압축: 활성화됨 (성능 최적화)

## 🐛 문제 해결

### 1. 도메인이 접속되지 않는 경우
```bash
# hosts 파일 확인
cat /etc/hosts | grep content.local

# Traefik 상태 확인
docker ps | grep traefik
```

### 2. 컨테이너가 시작되지 않는 경우
```bash
# 로그 확인
docker-compose logs content-engine

# 네트워크 확인
docker network ls | grep traefik
```

### 3. API 키 관련 오류
- `.env` 파일에 올바른 Gemini API 키가 설정되었는지 확인
- Google AI Studio에서 API 키 발급: https://makersuite.google.com/app/apikey

## 📦 빌드 및 배포

### 개발 모드 실행 (로컬)
```bash
npm install
npm run dev
```

### 프로덕션 빌드
```bash
docker-compose build
docker-compose up -d
```

### 재시작
```bash
docker-compose restart
```

### 중지
```bash
docker-compose down
```

## 🔗 관련 도메인
- Content Engine: http://content.local
- Hospital System: http://hospital.local (별도 프로젝트)

## 📝 노트
- 이 설정은 Traefik이 이미 실행 중이라고 가정합니다
- Traefik 설정이 없는 경우 `/traefik` 디렉토리의 설정을 참고하세요
- 192.168.0.202 IP는 외부 접속용입니다
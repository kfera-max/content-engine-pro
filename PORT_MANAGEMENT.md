# 포트 관리 문서 (고정 설정)
> ⚠️ **중요**: 이 문서의 포트 할당을 변경하지 마세요!

## 🔒 고정 포트 할당표

### Content Engine Pro
- **3005**: Docker 프로덕션 (Nginx) - **유지** ⚠️
- **3200**: 개발 서버 (Vite) - 메인 개발용
- **3201**: Express API 서버

### Hospital System  
- **3003**: Frontend 개발 서버
- **3004**: Docker Frontend (Nginx)
- **8001-8021**: Backend 서비스들

### 모니터링 (향후 설치)
- **3100**: Grafana
- **3101**: Prometheus
- **9090**: Prometheus (대체)

## 🚀 실행 명령어

### Content Engine Pro 개발 서버 시작
```bash
cd /home/egskin/my-project/content-engine-pro
npm run dev -- --port 3200 --host 0.0.0.0
```

### 접속 주소
- 개발: http://192.168.0.202:3200
- Docker (구버전): http://192.168.0.202:3005
- 프로덕션: https://content-engine-pro.onrender.com

## ⛔ 주의사항
1. 3005 Docker는 **삭제하지 말 것**
2. 포트 변경 시 이 문서 먼저 확인
3. 새 서비스 추가 시 이 문서에 기록

---
작성일: 2025-08-21
작성자: Claude + User
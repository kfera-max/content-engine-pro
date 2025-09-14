# 🚀 Content Engine Pro - 배포 현황

## ✅ 완료된 설정

### 1. Supabase 연결
- **프로젝트**: Content Engine Pro
- **Project ID**: `lmifzgwduruiuzipgarz`
- **Region**: Northeast Asia (Seoul)
- **URL**: https://lmifzgwduruiuzipgarz.supabase.co
- **상태**: ✅ 연결됨

### 2. GitHub 저장소
- **저장소**: EGDongAn/content-engine-pro (private)
- **계정**: EGDongAn (admin@wizu.kr)
- **브랜치**: feature/ui-enhancement
- **상태**: ⚠️ 권한 문제 (수동 push 필요)

### 3. Cloudflare Pages
- **프로젝트명**: content-engine-pro
- **배포 URL**:
  - Production: https://content-engine-pro.pages.dev
  - Preview: https://8cbb4c44.content-engine-pro.pages.dev
  - Branch: https://feature-ui-enhancement.content-engine-pro.pages.dev
- **환경 변수**: ✅ 설정 완료
  - VITE_SUPABASE_URL
  - VITE_SUPABASE_ANON_KEY
  - VITE_GEMINI_API_KEY
- **상태**: ✅ 배포 완료

## 📁 프로젝트 구조

```
/home/egskin/my-project/content-engine-pro/
├── .env                    # 로컬 개발 환경변수
├── .env.production        # 프로덕션 환경변수
├── supabase/
│   └── schema.sql         # 데이터베이스 스키마
├── dist/                  # 빌드 결과물
└── wrangler.json         # Cloudflare 설정
```

## 🔧 배포 명령어

### 로컬 개발
```bash
npm run dev                # 개발 서버 실행
```

### 프로덕션 빌드 및 배포
```bash
npm run build              # 프로덕션 빌드
wrangler pages deploy dist --project-name content-engine-pro  # Cloudflare 배포
```

### Supabase 관리
```bash
supabase status           # 연결 상태 확인
supabase db push         # 스키마 업데이트
```

## 🔄 CI/CD 워크플로우

현재 수동 배포 중. GitHub Actions 설정 필요:

1. **GitHub 저장소 권한 문제 해결**
   - Personal Access Token 권한 확인
   - 또는 SSH 키 설정

2. **자동 배포 설정**
   ```yaml
   # .github/workflows/deploy.yml
   on:
     push:
       branches: [main]
   ```

## 🌐 접속 정보

### 프로덕션 사이트
- **URL**: https://content-engine-pro.pages.dev
- **기능**:
  - ✅ Supabase 인증
  - ✅ 데이터베이스 연동
  - ✅ AI 기능 (Gemini)
  - ✅ localStorage → Supabase 마이그레이션

### 관리자 도구
- **Supabase Dashboard**: https://app.supabase.com/project/lmifzgwduruiuzipgarz
- **Cloudflare Dashboard**: https://dash.cloudflare.com

## 📝 다음 단계

1. **GitHub 권한 문제 해결**
   - SSH 키 설정 또는 PAT 권한 업데이트

2. **GitHub Actions 설정**
   - 자동 빌드 및 배포 파이프라인

3. **도메인 연결**
   - Custom domain 설정 (wizu.kr 서브도메인)

4. **모니터링 설정**
   - Supabase 사용량 모니터링
   - Cloudflare Analytics 설정

## 🔐 보안 체크리스트

- ✅ 환경 변수 분리 (.env, .env.production)
- ✅ Supabase RLS 정책 적용
- ✅ API 키 Cloudflare Secrets 저장
- ⚠️ GitHub 저장소 private 설정 (확인 필요)
- ⚠️ Service key는 프론트엔드에 노출 안됨

## 📊 성능 지표

- **빌드 크기**:
  - Total: ~2.6MB
  - Gzipped: ~740KB
  - ⚠️ 일부 청크가 500KB 초과 (최적화 필요)

- **빌드 시간**: ~8초

## 🆘 문제 해결

### GitHub Push 실패 시
```bash
# SSH로 전환
git remote set-url origin git@github.com:EGDongAn/content-engine-pro.git

# 또는 토큰으로 인증
git remote set-url origin https://<token>@github.com/EGDongAn/content-engine-pro.git
```

### Cloudflare 배포 실패 시
```bash
# 캐시 삭제 후 재빌드
rm -rf dist
npm run build
wrangler pages deploy dist --project-name content-engine-pro
```

### Supabase 연결 실패 시
```bash
# 재연결
supabase link --project-ref lmifzgwduruiuzipgarz
```

---

마지막 업데이트: 2025-09-14
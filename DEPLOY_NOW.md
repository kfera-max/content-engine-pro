# 🚀 즉시 배포 가이드

## ✅ GitHub 저장소 준비 완료!
**저장소**: https://github.com/EGDongAn/content-engine-pro

---

## 📱 PaaS 플랫폼 선택 (하나만 선택)

### 🟣 Option 1: Render (추천) ⭐
1. **접속**: https://render.com
2. **로그인/가입**
3. **New +** → **Static Site** 클릭
4. **Connect a repository** 클릭
5. **GitHub 연결** 및 권한 부여
6. **content-engine-pro** 저장소 선택
7. 설정 확인:
   - **Name**: content-engine-pro
   - **Branch**: main
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
8. **환경 변수 추가** (Environment):
   ```
   VITE_GEMINI_API_KEY = your_gemini_api_key
   VITE_SUPABASE_URL = your_supabase_url
   VITE_SUPABASE_ANON_KEY = your_anon_key
   ```
9. **Create Static Site** 클릭
10. **배포 URL**: `https://content-engine-pro.onrender.com`

### 🟢 Option 2: Netlify
1. **접속**: https://app.netlify.com
2. **Add new site** → **Import an existing project**
3. **GitHub** 선택
4. **Authorize Netlify** 클릭
5. **content-engine-pro** 저장소 선택
6. 설정 자동 감지 확인
7. **Environment variables** 추가:
   ```
   VITE_GEMINI_API_KEY = your_gemini_api_key
   VITE_SUPABASE_URL = your_supabase_url
   VITE_SUPABASE_ANON_KEY = your_anon_key
   ```
8. **Deploy site** 클릭
9. **배포 URL**: `https://content-engine-pro.netlify.app`

### ⚫ Option 3: Vercel
1. **접속**: https://vercel.com/new
2. **Import Git Repository**
3. **Add GitHub Account** → 권한 부여
4. **Import** content-engine-pro
5. **Environment Variables** 추가:
   ```
   VITE_GEMINI_API_KEY = your_gemini_api_key
   VITE_SUPABASE_URL = your_supabase_url
   VITE_SUPABASE_ANON_KEY = your_anon_key
   ```
6. **Deploy** 클릭
7. **배포 URL**: `https://content-engine-pro.vercel.app`

---

## 🔑 환경 변수 얻는 방법

### Gemini API Key
1. https://makersuite.google.com/app/apikey
2. **Create API Key** 클릭
3. 키 복사

### Supabase
1. https://supabase.com
2. 프로젝트 생성 또는 선택
3. **Settings** → **API**
4. **Project URL** 복사 (VITE_SUPABASE_URL)
5. **anon public** 키 복사 (VITE_SUPABASE_ANON_KEY)

---

## 🤖 자동 배포 활성화

PaaS 설정 완료 후:

```bash
# 자동 푸시 워처 실행
cd /home/egskin/my-project/content-engine-pro
./watch-git-push.sh main
```

또는 백그라운드 실행:
```bash
nohup ./watch-git-push.sh main > watch.log 2>&1 &
```

---

## ✨ 테스트

1. 파일 수정:
```bash
echo "<!-- Updated $(date) -->" >> index.html
```

2. 자동 프로세스:
   - ✅ 변경 감지 (2초)
   - ✅ Git 커밋
   - ✅ Git 푸시
   - ✅ PaaS 빌드 시작
   - ✅ 배포 완료 (2-5분)

---

## 📊 상태 확인

### 로컬 워처
```bash
# 프로세스 확인
ps aux | grep watch-git-push

# 로그 확인
tail -f watch.log
```

### GitHub
```bash
# 브라우저에서 열기
gh repo view --web

# 최근 커밋 확인
git log --oneline -5
```

### PaaS 대시보드
- **Render**: Dashboard → Logs
- **Netlify**: Deploys 탭
- **Vercel**: Deployments

---

## 🎉 완료 체크리스트

- [x] GitHub 저장소 생성
- [x] 코드 푸시 완료
- [ ] PaaS 플랫폼 선택
- [ ] 환경 변수 설정
- [ ] 첫 배포 확인
- [ ] 자동 워처 실행

---

## 🆘 도움말

문제가 있나요?

1. **빌드 실패**: 환경 변수 확인
2. **404 에러**: Publish Directory를 `dist`로 설정
3. **워처 중지**: `pkill -f watch-git-push`

GitHub 저장소: https://github.com/EGDongAn/content-engine-pro
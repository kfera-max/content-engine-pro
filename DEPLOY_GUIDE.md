# 🚀 Content Engine Pro - PaaS 자동 배포 가이드

## 📋 개요
로컬 파일 수정 → 자동 Git 푸시 → PaaS 자동 배포 시스템

## 🎯 지원 플랫폼

### 추천 플랫폼 (무료 티어)
1. **Render** ⭐ - 무료, 자동 SSL, 커스텀 도메인
2. **Netlify** ⭐ - 정적 사이트 최적화, 빠른 CDN
3. **Vercel** - Next.js 외에도 Vite 지원 우수
4. **Railway** - 간단한 설정, 좋은 UI
5. **Koyeb** - 글로벌 배포, 자동 스케일링

## 🛠️ 사전 준비

### 1. 필수 도구 설치
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install -y git inotify-tools

# macOS
brew install fswatch
```

### 2. 환경 변수 설정
```bash
cp .env.example .env
# .env 파일 편집하여 실제 값 입력
```

### 3. Git 저장소 생성
```bash
# GitHub에서 새 저장소 생성 후
git init
git remote add origin https://github.com/yourusername/content-engine-pro.git
git branch -M main
git add .
git commit -m "Initial commit"
git push -u origin main
```

## 🎨 플랫폼별 설정

### 📦 Render.com
1. [render.com](https://render.com) 가입
2. "New +" → "Static Site" 선택
3. GitHub 저장소 연결
4. 설정:
   - **Name**: content-engine-pro
   - **Branch**: main
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
5. 환경 변수 추가 (Environment)
6. "Create Static Site" 클릭

**자동 배포 URL**: `https://content-engine-pro.onrender.com`

### 🌐 Netlify
1. [netlify.com](https://netlify.com) 가입
2. "Add new site" → "Import an existing project"
3. GitHub 연결 및 저장소 선택
4. 설정 자동 감지 (netlify.toml)
5. 환경 변수 설정
6. "Deploy site" 클릭

**자동 배포 URL**: `https://content-engine-pro.netlify.app`

### ⚡ Vercel
1. [vercel.com](https://vercel.com) 가입
2. "New Project" → GitHub 저장소 import
3. 설정 자동 감지 (vercel.json)
4. 환경 변수 추가
5. "Deploy" 클릭

**자동 배포 URL**: `https://content-engine-pro.vercel.app`

### 🚂 Railway
1. [railway.app](https://railway.app) 가입
2. "New Project" → "Deploy from GitHub repo"
3. 저장소 선택
4. 설정 자동 감지 (railway.json)
5. Variables 탭에서 환경 변수 추가
6. 자동 배포 시작

**자동 배포 URL**: `https://content-engine-pro.up.railway.app`

### 🌍 Koyeb
1. [koyeb.com](https://koyeb.com) 가입
2. "Create App" → "GitHub"
3. 저장소 및 브랜치 선택
4. 설정:
   - **Build**: `npm install && npm run build`
   - **Run**: `npx serve dist -s -l $PORT`
5. 환경 변수 설정
6. "Deploy" 클릭

**자동 배포 URL**: `https://content-engine-pro-{username}.koyeb.app`

## 🔄 자동 배포 활성화

### 1. 자동 푸시 워처 실행
```bash
# 프로젝트 디렉토리에서
./watch-git-push.sh main

# 백그라운드 실행
nohup ./watch-git-push.sh main > watch.log 2>&1 &

# 로그 확인
tail -f watch.log
```

### 2. 배포 URL 저장 (선택사항)
```bash
# 배포된 URL 저장
echo "https://content-engine-pro.onrender.com" > .deploy-url
```

## 📊 배포 워크플로우

```
1. 파일 수정/저장
   ↓ (자동 감지)
2. watch-git-push.sh가 변경 감지
   ↓ (2초 디바운스)
3. 자동 커밋 & 푸시
   ↓ (Git webhook)
4. PaaS가 자동 빌드 시작
   ↓ (2-5분)
5. 새 버전 배포 완료
   ↓
6. 브라우저에서 확인
```

## 🔍 모니터링

### 배포 상태 확인
- **Render**: Dashboard → Logs
- **Netlify**: Deploys 탭
- **Vercel**: Dashboard → Deployments
- **Railway**: Deployments 탭
- **Koyeb**: Deployments → Logs

### 로컬 워처 상태
```bash
# 워처 프로세스 확인
ps aux | grep watch-git-push

# 최근 커밋 확인
git log --oneline -10

# 푸시 상태 확인
git status
```

## ⚙️ 고급 설정

### 특정 파일만 감시
```bash
# watch-git-push.sh 수정
inotifywait -r -e modify,create,delete \
  --include '\.(tsx?|jsx?|css|html)$' \
  .
```

### 빌드 최적화
```javascript
// vite.config.ts
export default {
  build: {
    minify: 'terser',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          utils: ['zod', 'dompurify']
        }
      }
    }
  }
}
```

### 캐시 설정
```yaml
# render.yaml
services:
  - type: web
    buildCommand: npm ci --cache .npm
    envVars:
      - key: NODE_ENV
        value: production
```

## 🚨 문제 해결

### 빌드 실패
```bash
# 로컬에서 빌드 테스트
npm run build

# 종속성 확인
npm install
npm audit fix
```

### 푸시 실패
```bash
# 원격 저장소 확인
git remote -v

# 강제 푸시 (주의!)
git push --force origin main
```

### 환경 변수 누락
- 각 PaaS 대시보드에서 Environment/Variables 확인
- VITE_ 접두사 확인 (Vite 프로젝트)

## 📝 체크리스트

- [ ] Git 저장소 생성 완료
- [ ] 환경 변수 설정 완료
- [ ] PaaS 플랫폼 선택 및 연결
- [ ] 자동 배포 활성화
- [ ] watch-git-push.sh 실행
- [ ] 첫 배포 성공 확인
- [ ] 커스텀 도메인 설정 (선택)

## 🎉 완료!

이제 파일을 수정하고 저장하면 자동으로 배포됩니다!

### 테스트
1. `src/App.tsx` 파일에서 텍스트 수정
2. 저장 (Ctrl+S)
3. 2-5분 후 배포 URL에서 확인

### 워처 중지
```bash
# 프로세스 찾기
ps aux | grep watch-git-push

# 중지
kill [PID]
```

## 📚 추가 자료
- [Render Docs](https://render.com/docs)
- [Netlify Docs](https://docs.netlify.com)
- [Vercel Docs](https://vercel.com/docs)
- [Railway Docs](https://docs.railway.app)
- [Koyeb Docs](https://www.koyeb.com/docs)
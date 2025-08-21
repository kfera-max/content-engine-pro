# 🚀 Content Engine Pro - 빠른 시작 가이드

## 1분 안에 클라우드 배포하기!

### 📋 사전 준비
- GitHub 계정
- PaaS 계정 (Render/Netlify/Vercel 중 하나)

### 🎯 Step 1: GitHub 저장소 생성
```bash
# GitHub에서 새 저장소 생성 후
git remote add origin https://github.com/YOUR_USERNAME/content-engine-pro.git
git push -u origin main
```

### 🌐 Step 2: PaaS 연결 (하나 선택)

#### Option A: Render (추천) ⭐
1. [render.com](https://render.com) 로그인
2. "New +" → "Static Site"
3. GitHub 저장소 선택
4. 자동 설정 감지됨
5. "Create Static Site" 클릭

#### Option B: Netlify
1. [netlify.com](https://netlify.com) 로그인
2. "Add new site" → "Import"
3. GitHub 저장소 선택
4. 자동 설정 감지됨

#### Option C: Vercel
1. [vercel.com](https://vercel.com) 로그인
2. "New Project"
3. GitHub import
4. 자동 설정 감지됨

### ⚡ Step 3: 환경 변수 설정
PaaS 대시보드에서:
```
VITE_GEMINI_API_KEY=your_key_here
VITE_SUPABASE_URL=your_url_here
VITE_SUPABASE_ANON_KEY=your_key_here
```

### 🔄 Step 4: 자동 배포 시작
```bash
# 터미널에서 실행
./watch-git-push.sh main

# 또는 백그라운드 실행
nohup ./watch-git-push.sh main &
```

### ✅ 완료!
이제 파일을 수정하고 저장하면 자동으로 배포됩니다!

---

## 🎮 테스트하기

1. 아무 파일이나 수정:
```bash
echo "<!-- Updated -->" >> index.html
```

2. 2초 후 자동으로:
   - Git 커밋 ✓
   - Git 푸시 ✓
   - PaaS 빌드 시작 ✓

3. 2-5분 후 확인:
   - https://your-app.render.com

---

## 🛠️ 문제 해결

### 빌드 실패?
```bash
npm install
npm run build  # 로컬 테스트
```

### 푸시 실패?
```bash
git pull origin main --rebase
git push
```

### 환경 변수?
- PaaS 대시보드 → Environment/Variables
- VITE_ 접두사 확인

---

## 📱 모니터링

### 워처 상태
```bash
ps aux | grep watch-git-push
tail -f watch.log
```

### 배포 상태
- Render: Dashboard → Logs
- Netlify: Deploys 탭
- Vercel: Deployments

---

## 🎉 축하합니다!
자동 배포 시스템이 작동 중입니다.
파일 저장 = 자동 배포! 🚀
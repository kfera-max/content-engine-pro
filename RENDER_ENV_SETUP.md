# 🔧 Render 환경 변수 설정 가이드

## ⚠️ 중요: 환경 변수 확인

Render 대시보드에서 다음 환경 변수가 설정되어 있는지 확인하세요:

### 필수 환경 변수

```bash
VITE_GEMINI_API_KEY=AIzaSyD6-m7U3_1MinEwodylWIs89xEIW7-Nh2g
```

---

## 📝 설정 방법

1. **Render 대시보드 접속**
   - https://dashboard.render.com 로그인
   - `content-engine-pro` 서비스 선택

2. **Environment 탭 이동**
   - 서비스 페이지에서 `Environment` 탭 클릭

3. **환경 변수 추가/수정**
   - Key: `VITE_GEMINI_API_KEY`
   - Value: `AIzaSyD6-m7U3_1MinEwodylWIs89xEIW7-Nh2g`
   - `Save Changes` 클릭

4. **재배포 트리거**
   - 환경 변수 변경 후 자동으로 재배포 시작
   - 또는 `Manual Deploy` → `Deploy latest commit` 클릭

---

## ✅ 수정 완료 사항

### 1. API 키 환경 변수 수정
- ❌ 이전: `process.env.API_KEY`
- ✅ 수정: `import.meta.env.VITE_GEMINI_API_KEY`

### 2. Tailwind CSS Production 설정
- ❌ 이전: CDN 사용 (개발용)
- ✅ 수정: PostCSS 사용 (프로덕션)

### 3. 수정된 파일들
- `/services/gemini/core.ts`
- `/src/modules/ai-consultant/services/geminiService.ts`
- `tailwind.config.js` (새로 생성)
- `postcss.config.js` (새로 생성)
- `/src/index.css` (새로 생성)

---

## 🚀 배포 상태 확인

### 정상 작동 확인 사항
1. **콘솔 에러 없음**
   - "Gemini API key is missing" 에러가 사라져야 함
   - Tailwind CDN 경고가 사라져야 함

2. **AI 기능 작동**
   - AI 상담사 채팅 기능
   - Business Consultant 분석 기능

### 테스트 방법
```javascript
// 브라우저 콘솔에서 확인
console.log(import.meta.env.VITE_GEMINI_API_KEY)
// undefined가 아닌 실제 키 값이 출력되어야 함
```

---

## 🔍 문제 해결

### 여전히 API 키 에러가 발생하는 경우

1. **Render 환경 변수 재확인**
   - 정확한 키 이름: `VITE_GEMINI_API_KEY`
   - 앞뒤 공백 없는지 확인
   - 값이 정확한지 확인

2. **재배포**
   - Manual Deploy 실행
   - Clear Build Cache 옵션 체크

3. **빌드 로그 확인**
   - Render 대시보드 → Logs
   - 빌드 과정에서 에러 확인

---

## 📊 현재 상태

- **GitHub**: 최신 코드 푸시 완료
- **Render**: 자동 배포 진행 중
- **환경 변수**: Render 대시보드에서 설정 필요
- **Tailwind**: Production 빌드로 전환 완료

---

*마지막 업데이트: 2025-08-21 11:07 KST*
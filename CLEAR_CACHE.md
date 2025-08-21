# 브라우저 캐시 초기화 가이드

## 문제 상황
JavaScript 파일이 업데이트되었지만 브라우저가 이전 버전을 캐시하고 있어 변경사항이 적용되지 않습니다.

## 해결 방법

### 방법 1: 강제 새로고침 (권장)
- **Windows/Linux**: `Ctrl + Shift + R` 또는 `Ctrl + F5`
- **Mac**: `Cmd + Shift + R`

### 방법 2: 개발자 도구에서 캐시 비활성화
1. 브라우저에서 `F12`를 눌러 개발자 도구 열기
2. **Network** 탭 선택
3. **Disable cache** 체크박스 선택
4. 개발자 도구를 열어둔 상태에서 페이지 새로고침

### 방법 3: 브라우저 캐시 완전 삭제
#### Chrome/Edge:
1. `Ctrl + Shift + Delete` (Mac: `Cmd + Shift + Delete`)
2. 시간 범위: "전체 기간"
3. "캐시된 이미지 및 파일" 선택
4. "인터넷 사용 기록 삭제" 클릭

### 방법 4: 시크릿/프라이빗 모드 사용
- **Chrome/Edge**: `Ctrl + Shift + N`
- **Firefox**: `Ctrl + Shift + P`
- **Safari**: `Cmd + Shift + N`

## 확인 방법

브라우저 콘솔(F12)에서 다음 실행:

```javascript
// 현재 로드된 notionService 확인
console.log('Proxy URL 함수 존재:', typeof getProxyBaseUrl === 'function');

// 강제로 새 버전 확인
fetch('/services/notionService.ts')
  .then(r => r.text())
  .then(text => {
    if (text.includes('getProxyBaseUrl')) {
      console.log('✅ 새 버전이 서버에 있음');
    } else {
      console.log('❌ 이전 버전이 서버에 있음');
    }
  });
```

## 개발자를 위한 팁

### Vite 재시작
```bash
# 모든 프로세스 종료 후 재시작
npm run dev:all
```

### 브라우저에서 확인
1. 네트워크 탭 열기 (F12 > Network)
2. 페이지 새로고침
3. JS 파일들이 `304 Not Modified`가 아닌 `200 OK`로 로드되는지 확인

## 문제가 지속되면

1. 다른 브라우저로 테스트
2. 다른 포트로 접속: `http://localhost:5173` 또는 `http://192.168.0.202:5173`
3. Vite 캐시 삭제:
   ```bash
   rm -rf node_modules/.vite
   npm run dev
   ```
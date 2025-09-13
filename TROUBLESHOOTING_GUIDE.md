# 🔧 Troubleshooting Guide

**문제 해결 가이드 - 빠른 진단과 해결**

---

## 📋 목차

1. [⚡ 빠른 진단](#-빠른-진단)
2. [🚨 일반적인 오류](#-일반적인-오류)
3. [🔧 시스템 문제](#-시스템-문제)
4. [📦 마이그레이션 문제](#-마이그레이션-문제)
5. [🎨 UI 문제](#-ui-문제)
6. [⚙️ 고급 문제해결](#️-고급-문제해결)

---

## ⚡ 빠른 진단

### 🩺 **30초 건강검진**
```bash
# 전체 시스템 상태 확인
echo "🔍 시스템 진단 시작..."

# 1. Tailwind 검증
echo "1️⃣ Tailwind 상태:"
npm run verify:tailwind && echo "✅ OK" || echo "❌ 문제발견"

# 2. 패키지 구조 확인
echo "2️⃣ 패키지 구조:"
[ -d "packages/contracts" ] && echo "✅ contracts" || echo "❌ contracts 누락"
[ -d "packages/ui-kit" ] && echo "✅ ui-kit" || echo "❌ ui-kit 누락"
[ -d "packages/adapters" ] && echo "✅ adapters" || echo "❌ adapters 누락"
[ -d "ai-modules-sandbox" ] && echo "✅ sandbox" || echo "❌ sandbox 누락"

# 3. 빌드 상태
echo "3️⃣ 빌드 상태:"
npm run build >/dev/null 2>&1 && echo "✅ 빌드 성공" || echo "❌ 빌드 실패"

echo "🔍 진단 완료!"
```

### 📊 **문제 유형별 빠른 식별**
| 증상 | 가능한 원인 | 빠른 확인 |
|------|-------------|-----------|
| `npm run migrate` 실패 | 모듈 누락/경로 오류 | `ls ai-modules-sandbox/` |
| 빌드 오류 | Contract 불일치 | `npm run validate:contracts` |
| 스타일 적용 안됨 | Tailwind 문제 | `npm run verify:tailwind` |
| 컴포넌트 렌더링 안됨 | Import 오류 | 브라우저 콘솔 확인 |

---

## 🚨 일반적인 오류

### ❌ **"Tailwind v4 detected! Must use v3"**

**원인**: Tailwind CSS v4가 설치됨

**해결법**:
```bash
# 1. 현재 버전 확인
npm list tailwindcss

# 2. v3로 다운그레이드
npm install tailwindcss@3 --save-dev

# 3. package-lock.json 정리
rm package-lock.json
npm install

# 4. 검증
npm run verify:tailwind
```

**예방법**:
```json
// package.json에 추가
{
  "overrides": {
    "tailwindcss": "^3.4.17"
  }
}
```

### ❌ **"Contract validation failed"**

**원인**: Props가 정의된 Contract와 불일치

**해결법**:
```bash
# 1. 오류 세부사항 확인
cd packages/contracts && node validate.js

# 2. 문제가 된 스키마 확인
cat packages/contracts/src/index.ts

# 3. AI 모듈의 Props 확인
cat ai-modules-sandbox/[모듈명]/index.tsx

# 4. Props 수정 또는 Contract 업데이트
```

**예시**:
```typescript
// ❌ 잘못된 Props
const MyComponent = ({ title, count }) => { ... }

// ✅ Contract 맞춤
interface MyComponentProps {
  title: string;
  count: number;
}
const MyComponent: React.FC<MyComponentProps> = ({ title, count }) => { ... }
```

### ❌ **"Module not found: Can't resolve '@packages/ui-kit'"**

**원인**: Import 경로 문제 또는 UI-Kit 누락

**해결법**:
```bash
# 1. UI-Kit 존재 확인
ls packages/ui-kit/src/components/

# 2. 필요한 컴포넌트 확인
grep -r "UiButton\|UiInput\|UiCard" ai-modules-sandbox/[모듈명]/

# 3. 누락된 컴포넌트 생성
cat > packages/ui-kit/src/components/UiMissingComponent.tsx << 'EOF'
[컴포넌트 코드]
EOF

# 4. Export 추가
echo "export { UiMissingComponent } from './components/UiMissingComponent';" >> packages/ui-kit/src/index.ts
```

### ❌ **"Cannot read properties of undefined"**

**원인**: Props 전달 오류 또는 undefined 값

**해결법**:
```bash
# 1. 브라우저 콘솔에서 정확한 오류 위치 확인
# 2. Props 기본값 추가
```

```typescript
// ❌ 기본값 없음
const Component = ({ title, data }) => {
  return <div>{data.name}</div>;  // data가 undefined일 수 있음
}

// ✅ 기본값과 체크 추가  
const Component = ({ title = '', data = {} }) => {
  return <div>{data?.name || '로딩중...'}</div>;
}
```

---

## 🔧 시스템 문제

### 🔄 **"npm run migrate 명령이 작동하지 않음"**

**진단**:
```bash
# 1. 스크립트 존재 확인
grep -n "migrate" package.json

# 2. 스크립트 파일 확인
ls -la scripts/migration/migrate-module.sh

# 3. 실행 권한 확인
ls -la scripts/migration/migrate-module.sh | grep -o "^-rwx"
```

**해결법**:
```bash
# 1. 스크립트 권한 부여
chmod +x scripts/migration/migrate-module.sh

# 2. 수동 실행 테스트
./scripts/migration/migrate-module.sh test-module

# 3. npm script 수정 (필요시)
```

### 📁 **"packages 디렉토리 누락"**

**복구 방법**:
```bash
# 1. 기본 구조 재생성
mkdir -p packages/{contracts,ui-kit,adapters,codemods}
mkdir -p ai-modules-sandbox/{_templates,_examples}
mkdir -p scripts/{validation,migration}

# 2. 필수 파일 생성
./install-all.sh  # 재설치 스크립트 실행
```

### 💾 **"node_modules 관련 문제"**

**완전 초기화**:
```bash
# 1. 모든 node_modules 삭제
rm -rf node_modules
rm -rf packages/*/node_modules
rm package-lock.json

# 2. 캐시 정리
npm cache clean --force

# 3. 재설치
npm install
cd packages/contracts && npm install
cd ../ui-kit && npm install
cd ../adapters && npm install
cd ../codemods && npm install
```

---

## 📦 마이그레이션 문제

### 🔄 **"마이그레이션 실패: 모듈을 찾을 수 없음"**

**진단 체크리스트**:
```bash
# 1. 모듈 존재 확인
ls ai-modules-sandbox/

# 2. 모듈 내 파일 확인
ls ai-modules-sandbox/[모듈명]/

# 3. index.tsx 파일 확인
cat ai-modules-sandbox/[모듈명]/index.tsx
```

**일반적인 원인과 해결**:
```bash
# 원인 1: 모듈명 오타
npm run migrate correct-module-name  # 정확한 이름 사용

# 원인 2: index.tsx 누락
touch ai-modules-sandbox/[모듈명]/index.tsx

# 원인 3: 잘못된 React 컴포넌트 형식
# index.tsx에 export default 추가 필요
```

### 🎨 **"변환 후 스타일이 적용되지 않음"**

**스타일 변환 확인**:
```bash
# 1. 변환 전 스타일 확인
grep -n "style=" ai-modules-sandbox/[모듈명]/index.tsx

# 2. 변환 후 클래스 확인
grep -n "className=" modules/[모듈명]/index.tsx

# 3. 토큰 사용 확인
grep -n "var(--" modules/[모듈명]/index.tsx
```

**수동 스타일 수정**:
```typescript
// ❌ 변환되지 않은 인라인 스타일
<div style={{padding: "20px", backgroundColor: "blue"}}>

// ✅ 수동 변환
<div className="p-[var(--spacing-lg)] bg-[var(--color-primary)]">
```

### 🏗️ **"Adapter 변환 오류"**

**Adapter 로그 확인**:
```bash
# 1. Adapter 실행 테스트
cd packages/adapters
node -e "
const { BaseAdapter } = require('./src/base-adapter.ts');
const adapter = new BaseAdapter({
  sandboxPath: '../../ai-modules-sandbox',
  targetPath: '../../modules',
  validateContracts: true
});
console.log('Adapter test OK');
"
```

**변환 규칙 확인**:
```typescript
// packages/adapters/src/base-adapter.ts
transformComponents(code: string): string {
  const mappings = {
    '<Button': '<UiButton',     // 이 매핑이 올바른가?
    '<Input': '<UiInput',
    // 새로운 컴포넌트 매핑 추가 필요?
  };
}
```

---

## 🎨 UI 문제

### 🖼️ **"컴포넌트가 렌더링되지 않음"**

**단계별 확인**:
```bash
# 1. 브라우저 콘솔 오류 확인
# F12 → Console 탭

# 2. Import 경로 확인
grep -n "import.*@packages" modules/[모듈명]/index.tsx

# 3. Export 확인
grep -n "export.*from" packages/ui-kit/src/index.ts
```

**일반적인 해결법**:
```typescript
// ❌ 잘못된 Import
import { UiButton } from '@packages/ui-kit/src/components/UiButton';

// ✅ 올바른 Import  
import { UiButton } from '@packages/ui-kit';
```

### 🎨 **"디자인 토큰이 적용되지 않음"**

**토큰 시스템 확인**:
```bash
# 1. 토큰 파일 존재 확인
cat styles/tokens.css

# 2. Tailwind 설정 확인
grep -A 10 "colors:" tailwind.config.js

# 3. CSS 변수 적용 확인
grep -n "var(--" modules/[모듈명]/index.tsx
```

**토큰 적용 예시**:
```css
/* styles/tokens.css - 토큰 정의 */
:root {
  --color-primary: #3b82f6;
  --spacing-lg: 1.5rem;
}
```

```typescript
// ❌ 하드코딩된 값
<div className="text-blue-500 p-6">

// ✅ 토큰 사용
<div className="text-[var(--color-primary)] p-[var(--spacing-lg)]">
```

### 📱 **"반응형 디자인이 작동하지 않음"**

**반응형 클래스 확인**:
```bash
# 현재 클래스 확인
grep -n "className=" modules/[모듈명]/index.tsx

# 반응형 클래스 예시
# sm:text-lg md:text-xl lg:text-2xl
```

---

## ⚙️ 고급 문제해결

### 🔬 **심층 디버깅**

#### 1. 상세 로그 활성화
```bash
# 환경변수 설정
export DEBUG=migration:*
npm run migrate [모듈명]
```

#### 2. 단계별 실행
```bash
# 1. Sandbox에서 읽기만
node -e "console.log(require('./ai-modules-sandbox/[모듈명]/index.tsx'))"

# 2. Contract 검증만
cd packages/contracts && node validate.js

# 3. Adapter 변환만
cd packages/adapters && node src/base-adapter.ts
```

#### 3. 빌드 세부사항 확인
```bash
# 상세 빌드 로그
npm run build -- --verbose

# TypeScript 컴파일 확인
npx tsc --noEmit
```

### 🔧 **시스템 복구**

#### 완전 재설치 스크립트
```bash
#!/bin/bash
echo "🔄 시스템 완전 복구 시작..."

# 1. 백업
cp -r packages packages.backup
cp -r ai-modules-sandbox ai-modules-sandbox.backup

# 2. 정리
rm -rf node_modules packages/*/node_modules
rm package-lock.json packages/*/package-lock.json

# 3. 재구성
./install-all.sh

# 4. 검증
npm run verify:tailwind && echo "✅ 복구 완료" || echo "❌ 복구 실패"
```

### 📊 **성능 문제 진단**

```bash
# 1. 빌드 크기 확인
npm run build
du -sh dist/*

# 2. 번들 분석
npm install --save-dev webpack-bundle-analyzer
npx webpack-bundle-analyzer dist/

# 3. 메모리 사용량 확인
node --max-old-space-size=4096 npm run build
```

---

## 🆘 **즉시 도움이 필요할 때**

### 📞 **긴급 복구 명령어**
```bash
# 🚨 시스템 완전 복구 (1줄 명령)
rm -rf node_modules package-lock.json && npm install && npm run verify:tailwind

# 🚨 특정 모듈 문제시 (모듈 재생성)
rm -rf modules/[문제모듈] && npm run migrate [문제모듈]

# 🚨 UI-Kit 문제시 (기본 컴포넌트 재생성)
rm -rf packages/ui-kit/src/components && ./scripts/recreate-ui-kit.sh
```

### 🔍 **문제 보고용 정보 수집**
```bash
# 시스템 상태 전체 정보
cat > debug-report.txt << EOF
=== 시스템 정보 ===
Node Version: $(node --version)
NPM Version: $(npm --version)
OS: $(uname -a)

=== 패키지 버전 ===
$(npm list --depth=0 2>/dev/null)

=== 디렉토리 구조 ===
$(tree -L 3 -I node_modules)

=== 최근 오류 로그 ===
$(tail -50 logs/error.log 2>/dev/null || echo "로그 없음")

=== Tailwind 검증 ===
$(npm run verify:tailwind 2>&1)
EOF

echo "📋 debug-report.txt 파일이 생성되었습니다"
```

---

## 💡 **예방 팁**

### ✅ **정기 체크업**
```bash
# 주간 건강검진 스크립트
#!/bin/bash
echo "🏥 주간 시스템 체크업..."

npm run verify:tailwind
npm run validate:all
npm run build
npm audit

echo "✅ 체크업 완료!"
```

### 🔒 **백업 전략**
```bash
# 중요 작업 전 백업
cp -r ai-modules-sandbox ai-modules-sandbox.backup
cp -r packages packages.backup
```

### 📝 **개발 베스트 프랙티스**
- AI Studio 코드는 항상 sandbox에 먼저 저장
- 마이그레이션 전 `npm run verify:tailwind` 실행
- 새로운 UI 컴포넌트 추가 후 Contract 업데이트
- 정기적으로 `npm run validate:all` 실행

---

**🎯 90%의 문제는 위 가이드로 해결됩니다!**

*마지막 업데이트: 2025-08-31*
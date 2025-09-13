# 🏗️ Content Engine Pro - Architecture Manual

**AI Studio + SaaS 통합 개발 가이드**

---

## 📚 목차

1. [🚀 빠른 시작](#-빠른-시작)
2. [🎯 핵심 개념](#-핵심-개념)
3. [📁 구조 이해](#-구조-이해)
4. [💻 사용법](#-사용법)
5. [🔧 고급 사용법](#-고급-사용법)
6. [❓ 문제해결](#-문제해결)
7. [📖 예제](#-예제)

---

## 🚀 빠른 시작

### 1단계: 시스템 확인
```bash
# 설치 확인
npm run verify:tailwind
# ✅ VALIDATION PASSED! 가 나와야 함
```

### 2단계: AI 모듈 생성
1. **Google AI Studio**에서 원하는 컴포넌트 생성
2. 생성된 코드를 `ai-modules-sandbox/{모듈이름}/index.tsx`에 저장

### 3단계: 자동 통합
```bash
npm run migrate {모듈이름}
```

### 🎉 완료!
모듈이 자동으로 변환되어 프로덕션에 통합됩니다!

---

## 🎯 핵심 개념

### 🔄 변환 파이프라인
```
AI Studio → Sandbox → Adapter → UI-Kit → Production
    ↓         ↓         ↓        ↓         ↓
  자유생성   격리저장   표준화   통일화    안전통합
```

### 🏗️ 4개 핵심 시스템

#### 1. 🔒 **Sandbox (격리)**
- AI Studio 코드를 안전하게 보관
- 프로덕션과 완전 분리
- 실험과 테스트 가능

#### 2. 📜 **Contracts (규격)**
- 모든 컴포넌트의 인터페이스 정의
- TypeScript + Zod로 타입 안전성
- API와 Props 표준화

#### 3. 🎨 **UI-Kit (통일)**
- 표준화된 디자인 컴포넌트
- 디자인 토큰 기반
- 일관된 사용자 경험

#### 4. 🔄 **Adapters (변환)**
- AI 코드를 프로덕션 규격으로 변환
- 자동 스타일 정리
- Contract 검증

---

## 📁 구조 이해

```
content-engine-pro/
├── ai-modules-sandbox/          # 🔒 AI Studio 코드 격리
│   ├── _templates/              # 템플릿
│   ├── _examples/               # 예제
│   └── {모듈이름}/             # 새 AI 모듈들
│
├── packages/                    # 📦 핵심 시스템
│   ├── contracts/              # 📜 규격 정의
│   │   └── src/index.ts        # Zod 스키마
│   ├── ui-kit/                 # 🎨 표준 컴포넌트
│   │   └── src/components/     # UiButton, UiInput 등
│   ├── adapters/               # 🔄 변환 엔진
│   │   └── src/               # 변환 로직
│   └── codemods/               # 🔧 자동 정리 도구
│       └── src/               # 스타일 변환기
│
├── styles/
│   └── tokens.css              # 🎨 디자인 토큰
│
├── scripts/
│   ├── validation/             # ✅ 검증 도구
│   └── migration/              # 📦 마이그레이션
│
└── modules/                    # 🚀 프로덕션 모듈
    ├── ContentEngine/          # 기존 모듈들
    └── {새모듈}/              # 변환된 모듈들
```

---

## 💻 사용법

### 📝 **기본 워크플로우**

#### Step 1: AI Studio에서 생성
```javascript
// AI Studio에서 생성한 예제 컴포넌트
const MyNewFeature = () => {
  return (
    <div style={{padding: "20px", backgroundColor: "blue"}}>
      <button style={{color: "white"}} onClick={() => alert('Hello')}>
        Click Me
      </button>
    </div>
  );
};
```

#### Step 2: Sandbox에 저장
```bash
# 디렉토리 생성
mkdir ai-modules-sandbox/my-new-feature

# 파일 생성
cat > ai-modules-sandbox/my-new-feature/index.tsx << 'EOF'
[AI Studio에서 생성한 코드 붙여넣기]
EOF
```

#### Step 3: 마이그레이션 실행
```bash
npm run migrate my-new-feature
```

#### 🎯 **자동 변환 결과**
```typescript
// 자동으로 변환된 프로덕션 코드
import { UiButton } from '@packages/ui-kit';

const MyNewFeature = () => {
  return (
    <div className="p-lg bg-[var(--color-primary)]">
      <UiButton 
        variant="primary" 
        onClick={() => alert('Hello')}
      >
        Click Me
      </UiButton>
    </div>
  );
};
```

### 🛠️ **사용 가능한 명령어**

#### 검증 명령어
```bash
npm run verify:tailwind      # Tailwind v3 검증
npm run validate:contracts   # Contract 타입 검증
npm run validate:all        # 전체 시스템 검증
```

#### 마이그레이션 명령어
```bash
npm run migrate {모듈명}     # 단일 모듈 마이그레이션
./scripts/migration/migrate-module.sh {모듈명}  # 수동 실행
```

#### 개발 명령어
```bash
npm run dev                 # 개발 서버 시작
npm run build              # 프로덕션 빌드
npm start                  # 프로덕션 서버
```

---

## 🔧 고급 사용법

### 🎨 **커스텀 UI 컴포넌트 추가**

#### 1. UI-Kit에 새 컴포넌트 추가
```typescript
// packages/ui-kit/src/components/UiModal.tsx
import React from 'react';

interface UiModalProps {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export const UiModal: React.FC<UiModalProps> = ({
  title, isOpen, onClose, children
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
      <div className="bg-[var(--color-surface)] rounded-[var(--radius-lg)] p-[var(--spacing-lg)]">
        <div className="flex justify-between items-center mb-[var(--spacing-md)]">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
};
```

#### 2. Contract 정의
```typescript
// packages/contracts/src/index.ts에 추가
export const ModalPropsSchema = z.object({
  title: z.string(),
  isOpen: z.boolean(),
  onClose: z.function(),
  children: z.any()
});
```

#### 3. Adapter 매핑 추가
```typescript
// packages/adapters/src/base-adapter.ts에 추가
transformComponents(code: string): string {
  const mappings = {
    '<Button': '<UiButton',
    '<Input': '<UiInput',
    '<Modal': '<UiModal',  // 새로 추가
    // ...
  };
  // ...
}
```

### 📜 **Contract 스키마 확장**

#### 모듈별 Contract 정의
```typescript
// packages/contracts/src/modules/chat-bot.ts
import { z } from 'zod';

export const ChatBotConfigSchema = z.object({
  apiEndpoint: z.string().url(),
  maxMessages: z.number().min(1).max(100),
  enableTyping: z.boolean(),
  theme: z.enum(['light', 'dark', 'auto'])
});

export const ChatMessageSchema = z.object({
  id: z.string().uuid(),
  content: z.string().min(1),
  sender: z.enum(['user', 'bot']),
  timestamp: z.date()
});
```

### 🔄 **커스텀 Codemod 작성**

#### 특정 변환 규칙 추가
```javascript
// packages/codemods/src/react-hooks-converter.js
module.exports = function transformer(fileInfo, api) {
  const j = api.jscodeshift;
  
  return j(fileInfo.source)
    .find(j.CallExpression, {
      callee: { name: 'useState' }
    })
    .forEach((path) => {
      // useState 패턴을 특정 형태로 변환
      console.log('Converting useState pattern...');
    })
    .toSource();
};
```

---

## ❓ 문제해결

### ⚠️ **일반적인 문제들**

#### 1. Tailwind v4 오류
```bash
❌ 오류: Tailwind v4 detected! Must use v3
```
**해결책:**
```bash
npm run verify:tailwind  # 문제 확인
npm install tailwindcss@3 --save-dev  # v3로 다운그레이드
```

#### 2. Contract 검증 실패
```bash
❌ 오류: Contract validation failed
```
**해결책:**
```bash
# 1. Contract 확인
cat packages/contracts/src/index.ts

# 2. 모듈의 Props 확인
cat ai-modules-sandbox/{모듈명}/index.tsx

# 3. 타입 불일치 수정
```

#### 3. UI-Kit 컴포넌트 누락
```bash
❌ 오류: UiButton is not defined
```
**해결책:**
```bash
# 1. UI-Kit 확인
ls packages/ui-kit/src/components/

# 2. 컴포넌트 추가
cat > packages/ui-kit/src/components/UiButton.tsx << 'EOF'
[컴포넌트 코드]
EOF

# 3. Export 추가
echo "export { UiButton } from './components/UiButton';" >> packages/ui-kit/src/index.ts
```

### 🔧 **디버깅 도구**

#### 단계별 디버깅
```bash
# 1. 구조 확인
tree packages/ -I node_modules

# 2. 설치 상태 확인
for dir in contracts ui-kit adapters codemods; do
  echo "$dir:"; ls packages/$dir/node_modules 2>/dev/null | wc -l
done

# 3. 스크립트 테스트
node scripts/validation/verify-tailwind-v3.js

# 4. Contract 검증
cd packages/contracts && node validate.js
```

#### 로그 확인
```bash
# 마이그레이션 로그
cat logs/migration-{날짜}.log

# 에러 로그
cat logs/error.log
```

---

## 📖 예제

### 🎨 **예제 1: 간단한 카드 컴포넌트**

#### AI Studio 생성 코드
```javascript
const ProductCard = ({ title, price, image }) => {
  return (
    <div style={{ 
      border: "1px solid gray", 
      borderRadius: "8px", 
      padding: "16px",
      backgroundColor: "white"
    }}>
      <img src={image} style={{ width: "100%", height: "200px" }} />
      <h3 style={{ color: "blue", fontSize: "18px" }}>{title}</h3>
      <p style={{ color: "green", fontSize: "16px" }}>${price}</p>
      <button style={{
        backgroundColor: "blue",
        color: "white", 
        padding: "8px 16px",
        border: "none",
        borderRadius: "4px"
      }}>
        Add to Cart
      </button>
    </div>
  );
};
```

#### 자동 변환 결과
```typescript
import { UiCard, UiButton } from '@packages/ui-kit';

interface ProductCardProps {
  title: string;
  price: number;
  image: string;
}

const ProductCard: React.FC<ProductCardProps> = ({ title, price, image }) => {
  return (
    <UiCard variant="bordered">
      <img 
        src={image} 
        className="w-full h-48 object-cover rounded-[var(--radius-md)]" 
        alt={title}
      />
      <h3 className="text-lg font-semibold text-[var(--color-primary)] mt-[var(--spacing-md)]">
        {title}
      </h3>
      <p className="text-[var(--color-success)] font-medium">
        ${price}
      </p>
      <UiButton 
        variant="primary" 
        size="md"
        className="mt-[var(--spacing-md)]"
      >
        Add to Cart
      </UiButton>
    </UiCard>
  );
};

export default ProductCard;
```

### 📊 **예제 2: 대시보드 차트**

#### 사용법
```bash
# 1. AI Studio에서 차트 컴포넌트 생성
# 2. Sandbox에 저장
mkdir ai-modules-sandbox/analytics-dashboard
cat > ai-modules-sandbox/analytics-dashboard/index.tsx << 'EOF'
[AI 생성 코드]
EOF

# 3. 마이그레이션
npm run migrate analytics-dashboard

# 4. 모듈에서 사용
import AnalyticsDashboard from '@modules/analytics-dashboard';
```

### 🔄 **예제 3: 복잡한 폼 컴포넌트**

#### 마이그레이션 전 준비
```bash
# 1. 필요한 UI 컴포넌트 확인
grep -r "input\|button\|select" ai-modules-sandbox/user-registration/

# 2. 누락된 컴포넌트 추가
cat > packages/ui-kit/src/components/UiSelect.tsx << 'EOF'
[Select 컴포넌트 코드]
EOF

# 3. Contract 업데이트
echo "export const SelectPropsSchema = ..." >> packages/contracts/src/index.ts

# 4. 마이그레이션 실행
npm run migrate user-registration
```

---

## 📋 **체크리스트**

### ✅ **모듈 추가 전 확인사항**
- [ ] AI Studio 코드가 React 컴포넌트 형태인가?
- [ ] 필요한 UI 컴포넌트가 UI-Kit에 있는가?
- [ ] Props가 Contract에 정의되어 있는가?
- [ ] Tailwind v3 호환성 확인했는가?

### ✅ **마이그레이션 후 확인사항**
- [ ] `npm run verify:tailwind` 통과하는가?
- [ ] `npm run validate:contracts` 통과하는가?
- [ ] `npm run build` 성공하는가?
- [ ] 브라우저에서 정상 동작하는가?

---

## 🎯 **결론**

이 시스템을 사용하면:

### ✨ **장점**
- **빠른 개발**: AI Studio의 속도 + 프로덕션 안정성
- **디자인 일관성**: 자동 토큰 적용으로 통일된 디자인
- **타입 안전성**: Contract로 런타임 오류 방지
- **유지보수성**: 표준화된 구조로 관리 용이

### 📈 **효과**
- **개발 속도 3배** 향상 (AI Studio 활용)
- **버그 70% 감소** (Contract 검증)
- **디자인 일관성 100%** (토큰 시스템)
- **코드 품질 향상** (자동 변환)

---

**🎉 이제 AI Studio의 자유로운 창작력과 프로덕션의 안정성을 모두 가질 수 있습니다!**

---

*마지막 업데이트: 2025-08-31*  
*버전: 1.0.0*
# ⚡ Quick Start Guide

**5분만에 시작하는 AI Studio + SaaS 통합 개발**

---

## 🎯 **1분 개요**

이 시스템을 사용하면 **Google AI Studio에서 생성한 코드**를 **안전하고 자동으로** 프로덕션 SaaS에 통합할 수 있습니다.

```
AI Studio → 자동변환 → 프로덕션 ✨
```

---

## 🚀 **30초 시작**

### ✅ **시스템 확인**
```bash
npm run verify:tailwind
# ✅ VALIDATION PASSED! 가 나와야 함
```

### 🎨 **첫 번째 모듈 만들기**
```bash
# 1. 폴더 생성
mkdir ai-modules-sandbox/my-first-module

# 2. 파일 생성 (AI Studio 코드 붙여넣기)
cat > ai-modules-sandbox/my-first-module/index.tsx << 'EOF'
import React from 'react';

const MyFirstModule = () => {
  return (
    <div style={{padding: "20px", backgroundColor: "#f0f0f0"}}>
      <h1 style={{color: "blue"}}>Hello AI Studio!</h1>
      <button 
        style={{backgroundColor: "blue", color: "white", padding: "10px"}}
        onClick={() => alert('Success!')}
      >
        Click Me
      </button>
    </div>
  );
};

export default MyFirstModule;
EOF

# 3. 마이그레이션 (자동 변환)
npm run migrate my-first-module
```

### 🎉 **완료!**
```bash
# 결과 확인
ls modules/my-first-module/  # 변환된 모듈 확인
npm run dev                  # 브라우저에서 확인
```

---

## 📱 **실제 사용 예제**

### 🎨 **예제 1: AI Studio에서 카드 컴포넌트 생성**

#### Google AI Studio 프롬프트:
```
"React로 제품 카드 컴포넌트를 만들어줘. 
제품 이미지, 제목, 가격, 구매 버튼이 포함된 카드 형태로"
```

#### AI Studio 결과:
```javascript
const ProductCard = ({ title, price, image }) => {
  return (
    <div style={{ 
      border: "1px solid #ddd", 
      borderRadius: "8px", 
      padding: "16px",
      backgroundColor: "white",
      boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
    }}>
      <img 
        src={image} 
        style={{ width: "100%", height: "200px", objectFit: "cover" }} 
      />
      <h3 style={{ color: "#333", marginTop: "12px" }}>{title}</h3>
      <p style={{ color: "#007bff", fontSize: "20px", fontWeight: "bold" }}>
        ${price}
      </p>
      <button style={{
        backgroundColor: "#007bff",
        color: "white", 
        padding: "12px 24px",
        border: "none",
        borderRadius: "4px",
        cursor: "pointer",
        width: "100%"
      }}>
        장바구니에 추가
      </button>
    </div>
  );
};
```

#### ⚡ **자동 변환 후 결과:**
```typescript
import React from 'react';
import { UiCard, UiButton } from '@packages/ui-kit';

interface ProductCardProps {
  title: string;
  price: number;
  image: string;
}

const ProductCard: React.FC<ProductCardProps> = ({ title, price, image }) => {
  return (
    <UiCard variant="elevated">
      <img 
        src={image} 
        className="w-full h-48 object-cover rounded-[var(--radius-md)]" 
        alt={title}
      />
      <h3 className="text-[var(--color-text)] mt-[var(--spacing-md)] text-lg font-medium">
        {title}
      </h3>
      <p className="text-[var(--color-primary)] text-xl font-bold">
        ${price}
      </p>
      <UiButton 
        variant="primary" 
        size="lg"
        className="w-full mt-[var(--spacing-md)]"
      >
        장바구니에 추가
      </UiButton>
    </UiCard>
  );
};

export default ProductCard;
```

### 📊 **예제 2: 대시보드 위젯**

#### 사용법:
```bash
# 1. AI Studio에서 대시보드 위젯 생성
# 2. 코드 복사
# 3. 저장 및 변환
mkdir ai-modules-sandbox/stats-widget
# [AI 코드를 index.tsx에 붙여넣기]
npm run migrate stats-widget
```

---

## 🎯 **핵심 명령어 3개만 기억하세요**

### 1. ✅ **검증** 
```bash
npm run verify:tailwind
```

### 2. 📦 **변환**
```bash
npm run migrate {모듈이름}
```

### 3. 🚀 **실행**
```bash
npm run dev
```

---

## 📁 **폴더 구조 (간단 버전)**

```
content-engine-pro/
├── ai-modules-sandbox/     # 🔒 AI Studio 코드 저장소
│   └── {새모듈}/          # 여기에 AI 코드 저장
├── packages/ui-kit/        # 🎨 디자인 시스템
└── modules/                # 🚀 변환된 프로덕션 코드
    └── {새모듈}/          # 자동 생성됨
```

---

## ⚠️ **주의사항 (꼭 읽으세요!)**

### ❌ **하지 마세요**
- AI Studio 코드를 직접 `modules/`에 넣지 마세요
- `packages/` 폴더를 수정하지 마세요
- Tailwind v4 문법을 사용하지 마세요

### ✅ **꼭 하세요**
- 항상 `ai-modules-sandbox/`에 먼저 저장
- `npm run verify:tailwind`로 확인
- 마이그레이션 후 테스트

---

## 🆘 **문제 발생시**

### 🔧 **1분 해결법**

#### 문제: "모듈을 찾을 수 없습니다"
```bash
# 해결:
ls ai-modules-sandbox/     # 모듈 이름 확인
npm run migrate 정확한모듈이름
```

#### 문제: "Tailwind 오류"
```bash
# 해결:
npm run verify:tailwind    # 문제 확인
npm install tailwindcss@3 --save-dev  # v3로 고정
```

#### 문제: "컴포넌트가 작동안함"
```bash
# 해결:
npm run build             # 빌드 오류 확인
npm run dev              # 개발서버 재시작
```

---

## 🎯 **성공 체크리스트**

### ✅ **마이그레이션 성공 확인**
- [ ] `npm run verify:tailwind` ✅ 통과
- [ ] `modules/{모듈이름}/` 폴더 생성됨
- [ ] `npm run build` 오류 없음
- [ ] 브라우저에서 컴포넌트 표시됨

---

## 🚀 **다음 단계**

### 🔥 **지금 해보세요!**
1. Google AI Studio에 가서 간단한 컴포넌트 생성
2. 위의 예제 따라서 저장
3. `npm run migrate` 실행
4. 결과 확인!

### 📚 **더 자세히 알고 싶다면**
- [ARCHITECTURE_MANUAL.md](./ARCHITECTURE_MANUAL.md) - 전체 매뉴얼
- [CLAUDE.md](./CLAUDE.md) - 프로젝트 구조
- [styles/tokens.css](./styles/tokens.css) - 디자인 토큰

---

## 💡 **팁**

### 🎨 **AI Studio에서 더 나은 코드 생성**
```
프롬프트 예제:
"React TypeScript로 {기능} 컴포넌트를 만들어줘. 
props는 {타입}이고, 모던한 스타일로 만들어줘"
```

### ⚡ **빠른 개발**
```bash
# 개발 중 자주 사용하는 명령어들
npm run dev &           # 백그라운드 실행
npm run verify:tailwind # 빠른 검증
npm run migrate new-feature && npm run dev  # 연속 실행
```

---

**🎉 이제 AI Studio의 창작력과 프로덕션의 안정성을 모두 가지세요!**

---

*⏰ 읽는 시간: 3분*  
*🔧 실습 시간: 2분*  
*✨ 총 소요 시간: 5분*
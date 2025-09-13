# Content Engine Pro - 전체 문서

> 이 문서는 Content Engine Pro 프로젝트의 모든 매뉴얼을 Notion으로 가져오기 위해 통합된 문서입니다.

---

## 📚 목차

1. [아키텍처 매뉴얼](#아키텍처-매뉴얼)
2. [빠른 시작 가이드](#빠른-시작-가이드)
3. [README 매뉴얼](#readme-매뉴얼)
4. [예제 및 템플릿](#예제-및-템플릿)
5. [문제 해결 가이드](#문제-해결-가이드)

---

# 아키텍처 매뉴얼

## 🏗️ Content Engine Pro - 모듈식 아키텍처 매뉴얼

### 📋 목차
1. [프로젝트 구조](#프로젝트-구조)
2. [핵심 패키지](#핵심-패키지)
3. [계약 시스템](#계약-시스템)
4. [마이그레이션 가이드](#마이그레이션-가이드)
5. [개발 워크플로우](#개발-워크플로우)

### 프로젝트 구조

```
content-engine-pro/
├── packages/               # 모듈식 패키지
│   ├── contracts/         # API 계약 (Zod 스키마)
│   ├── ui-kit/           # 표준 UI 컴포넌트
│   ├── adapters/         # 어댑터 패턴
│   └── codemods/         # 코드 변환 도구
├── ai-modules-sandbox/    # AI 생성 코드 격리 영역
├── scripts/              # 자동화 스크립트
│   ├── migration/        # 마이그레이션 도구
│   ├── validation/       # 검증 스크립트
│   └── setup/           # 설정 도구
└── styles/              # 디자인 시스템
    └── tokens.css       # 디자인 토큰
```

### 핵심 패키지

#### 1. Contracts (`/packages/contracts`)
API 및 Props 인터페이스를 Zod 스키마로 정의하여 타입 안정성 보장

```typescript
// 예시: 모듈 Props 계약
export const ModulePropsSchema = z.object({
  data: z.array(DataItemSchema),
  onUpdate: z.function().args(z.string()).returns(z.promise(z.void())),
  config: ConfigSchema.optional()
});
```

#### 2. UI-Kit (`/packages/ui-kit`)
표준화된 React 컴포넌트 라이브러리

```typescript
// 표준 컴포넌트 매핑
export * from './components/Button';
export * from './components/Card';
export * from './components/Input';
export * from './components/Modal';
```

#### 3. Adapters (`/packages/adapters`)
AI 생성 코드를 프로덕션 코드로 변환

```typescript
// 어댑터 패턴 예시
export class ModuleAdapter {
  constructor(private sandboxModule: any) {}
  
  toProduction(): ProductionModule {
    // 변환 로직
    return new ProductionModule(
      this.validateProps(),
      this.mapComponents(),
      this.applyStyles()
    );
  }
}
```

#### 4. Codemods (`/packages/codemods`)
자동 코드 변환 도구

```javascript
// Tailwind v4 → v3 변환
module.exports = function(fileInfo, api) {
  const j = api.jscodeshift;
  return j(fileInfo.source)
    .find(j.Literal, { value: /@theme/ })
    .replaceWith(() => j.literal(''))
    .toSource();
};
```

### 계약 시스템

#### 계약 정의 프로세스
1. **스키마 정의**: Zod로 인터페이스 정의
2. **타입 생성**: 스키마에서 TypeScript 타입 추출
3. **검증**: 런타임 및 빌드 타임 검증
4. **문서화**: 자동 API 문서 생성

#### 계약 파일 구조
```
contracts/
├── schemas/
│   ├── common.ts         # 공통 스키마
│   ├── modules.ts        # 모듈 스키마
│   └── api.ts           # API 스키마
├── types/
│   └── generated.ts      # 자동 생성된 타입
└── validators/
    └── index.ts          # 검증 함수
```

### 마이그레이션 가이드

#### 기존 모듈 마이그레이션
```bash
# 1. 모듈 분석
npm run analyze:module ContentEngine

# 2. 계약 생성
npm run generate:contract ContentEngine

# 3. 어댑터 생성
npm run create:adapter ContentEngine

# 4. 마이그레이션 실행
npm run migrate ContentEngine
```

#### 새 모듈 추가
```bash
# 1. 샌드박스에 모듈 생성
mkdir ai-modules-sandbox/NewModule

# 2. 계약 정의
npm run contract:new NewModule

# 3. 어댑터 구현
npm run adapter:new NewModule

# 4. 프로덕션 통합
npm run integrate NewModule
```

### 개발 워크플로우

#### 1. AI Studio 워크플로우
```mermaid
graph LR
    A[AI 생성] --> B[샌드박스 저장]
    B --> C[계약 검증]
    C --> D[어댑터 적용]
    D --> E[프로덕션 통합]
```

#### 2. 직접 개발 워크플로우
```mermaid
graph LR
    A[계약 정의] --> B[구현]
    B --> C[UI-Kit 사용]
    C --> D[테스트]
    D --> E[배포]
```

#### 3. 검증 파이프라인
```bash
# 전체 검증
npm run validate:all

# 개별 검증
npm run verify:tailwind      # Tailwind v3 검증
npm run validate:contracts   # 계약 검증
npm run check:ui-kit         # UI 컴포넌트 검증
```

---

# 빠른 시작 가이드

## 🚀 Content Engine Pro - 빠른 시작 가이드

### 1분 설정 ⚡

```bash
# 1. 의존성 설치
npm install

# 2. 환경 변수 설정
cp .env.example .env.local
# VITE_GEMINI_API_KEY 추가

# 3. 개발 서버 시작
npm run dev
```

### 프로젝트 구조 이해하기

#### 핵심 디렉토리
- **`/modules`** - 기능 모듈 (ContentEngine, AiConsultant 등)
- **`/packages`** - 모듈식 패키지 (contracts, ui-kit, adapters)
- **`/ai-modules-sandbox`** - AI 생성 코드 격리 영역
- **`/scripts`** - 자동화 도구

### 새 기능 추가하기

#### 옵션 1: AI Studio 사용
```bash
# 1. AI로 모듈 생성 후 샌드박스에 저장
# 2. 마이그레이션 실행
npm run migrate YourModule
```

#### 옵션 2: 직접 개발
```bash
# 1. 계약 정의
cd packages/contracts
npm run new:schema YourModule

# 2. 구현
cd ../../modules
mkdir YourModule
# UI-Kit 컴포넌트 사용하여 구현
```

### 주요 명령어

```bash
# 개발
npm run dev              # 개발 서버 (포트 3200)
npm run build            # 프로덕션 빌드

# 검증
npm run verify:tailwind  # Tailwind v3 확인
npm run validate:all     # 전체 검증

# 마이그레이션
npm run migrate MODULE   # 모듈 마이그레이션
```

### 디버깅 팁

1. **포트 충돌**: 3200, 3201 포트 확인
2. **Tailwind 오류**: `npm run verify:tailwind` 실행
3. **타입 오류**: 계약 스키마 확인
4. **API 오류**: Gemini API 키 확인

---

# README 매뉴얼

## 📖 Content Engine Pro - README 매뉴얼

### 프로젝트 소개

Content Engine Pro는 AI 기반 콘텐츠 생성 및 비즈니스 컨설팅 플랫폼입니다.

### 주요 특징

✨ **모듈식 아키텍처**
- 플러그인 기반 확장 가능 구조
- 표준화된 계약 시스템
- AI 모듈 격리 환경

🤖 **AI 통합**
- Gemini API 통합
- 파일 처리 (Word, PDF, Excel)
- 지능형 콘텐츠 생성

🎨 **디자인 시스템**
- Tailwind CSS v3
- 디자인 토큰 시스템
- 표준 UI 컴포넌트

### 설치 방법

```bash
# 저장소 클론
git clone [repository-url]
cd content-engine-pro

# 의존성 설치
npm install

# 환경 변수 설정
cp .env.example .env.local
# VITE_GEMINI_API_KEY 설정

# 개발 서버 시작
npm run dev
```

### 환경 변수

```env
# 필수
VITE_GEMINI_API_KEY=your_api_key

# 포트 (시스템 예약 - 변경 금지)
VITE_DEV_PORT=3200
VITE_API_PORT=3201
```

### 기술 스택

- **Frontend**: React, TypeScript, Vite
- **Styling**: Tailwind CSS v3 (v4 사용 금지)
- **State**: React Context API
- **AI**: Google Gemini API
- **File Processing**: mammoth, pdfjs-dist, xlsx

### 개발 가이드

#### 코드 스타일
- TypeScript strict mode 사용
- ESLint 규칙 준수
- Prettier 포맷팅

#### 컴포넌트 규칙
- UI-Kit 컴포넌트 우선 사용
- 디자인 토큰 시스템 준수
- Props 계약 정의 필수

#### Git 워크플로우
```bash
# 기능 브랜치 생성
git checkout -b feature/your-feature

# 변경사항 커밋
git add .
git commit -m "feat: description"

# 푸시
git push origin feature/your-feature
```

---

# 예제 및 템플릿

## 📝 Content Engine Pro - 예제 및 템플릿

### 모듈 템플릿

#### 기본 모듈 구조
```typescript
// modules/YourModule/index.tsx
import React from 'react';
import { useModuleContract } from '@/packages/contracts';
import { UiButton, UiCard } from '@/packages/ui-kit';

export const YourModule: React.FC = () => {
  const contract = useModuleContract('YourModule');
  
  return (
    <UiCard>
      <h2>Your Module</h2>
      <UiButton onClick={contract.actions.process}>
        Process
      </UiButton>
    </UiCard>
  );
};
```

#### 계약 정의
```typescript
// packages/contracts/schemas/your-module.ts
import { z } from 'zod';

export const YourModuleSchema = z.object({
  config: z.object({
    apiKey: z.string().optional(),
    endpoint: z.string().url()
  }),
  data: z.array(z.object({
    id: z.string(),
    content: z.string()
  })),
  actions: z.object({
    process: z.function()
      .args(z.string())
      .returns(z.promise(z.void()))
  })
});

export type YourModuleContract = z.infer<typeof YourModuleSchema>;
```

#### 어댑터 구현
```typescript
// packages/adapters/your-module.adapter.ts
export class YourModuleAdapter {
  constructor(private sandboxModule: any) {}
  
  toProduction(): ProductionModule {
    // 1. Props 검증
    const validatedProps = this.validateProps();
    
    // 2. 컴포넌트 매핑
    const mappedComponents = this.mapToUiKit();
    
    // 3. 스타일 변환
    const cleanStyles = this.convertStyles();
    
    return new ProductionModule({
      props: validatedProps,
      components: mappedComponents,
      styles: cleanStyles
    });
  }
  
  private validateProps() {
    return YourModuleSchema.parse(this.sandboxModule.props);
  }
  
  private mapToUiKit() {
    // AI 컴포넌트를 UI-Kit으로 매핑
    return {
      Button: 'UiButton',
      Card: 'UiCard',
      Input: 'UiInput'
    };
  }
  
  private convertStyles() {
    // 인라인 스타일을 Tailwind v3로 변환
    return this.sandboxModule.styles
      .replace(/style={{.*?}}/g, '')
      .replace(/className="(.*?)"/g, (match, classes) => {
        return `className="${this.convertToTailwindV3(classes)}"`;
      });
  }
}
```

### AI 서비스 통합

#### Gemini 서비스 설정
```typescript
// services/gemini/your-feature.ts
import { createGeminiClient } from './core';

export class YourFeatureService {
  private client = createGeminiClient();
  
  async generateContent(prompt: string) {
    try {
      const result = await this.client.generateContent({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048
        }
      });
      
      return result.response.text();
    } catch (error) {
      console.error('Generation failed:', error);
      throw error;
    }
  }
  
  async processFile(file: File) {
    const content = await this.extractFileContent(file);
    return this.generateContent(content);
  }
}
```

### 디자인 토큰 사용

#### CSS 변수 정의
```css
/* styles/tokens.css */
:root {
  /* Colors */
  --color-primary: #3b82f6;
  --color-secondary: #8b5cf6;
  --color-success: #10b981;
  --color-warning: #f59e0b;
  --color-error: #ef4444;
  
  /* Spacing */
  --spacing-xs: 0.25rem;
  --spacing-sm: 0.5rem;
  --spacing-md: 1rem;
  --spacing-lg: 1.5rem;
  --spacing-xl: 2rem;
  
  /* Typography */
  --font-body: 'Inter', sans-serif;
  --font-heading: 'Poppins', sans-serif;
  --font-size-sm: 0.875rem;
  --font-size-md: 1rem;
  --font-size-lg: 1.125rem;
  
  /* Borders */
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 1rem;
}
```

#### 컴포넌트에서 사용
```tsx
// UI-Kit 컴포넌트
export const UiButton: React.FC<ButtonProps> = ({ 
  variant = 'primary',
  children,
  ...props 
}) => {
  const variantClasses = {
    primary: 'bg-blue-500 hover:bg-blue-600',
    secondary: 'bg-purple-500 hover:bg-purple-600',
    outline: 'border-2 border-gray-300 hover:border-gray-400'
  };
  
  return (
    <button
      className={`
        px-4 py-2 rounded-md font-medium
        transition-colors duration-200
        ${variantClasses[variant]}
      `}
      style={{
        borderRadius: 'var(--radius-md)',
        fontFamily: 'var(--font-body)'
      }}
      {...props}
    >
      {children}
    </button>
  );
};
```

### 마이그레이션 스크립트

#### 모듈 마이그레이션
```bash
#!/bin/bash
# scripts/migration/migrate-module.sh

MODULE_NAME=$1

echo "🔄 Migrating module: $MODULE_NAME"

# 1. 분석
echo "📊 Analyzing module structure..."
node scripts/analyze-module.js $MODULE_NAME

# 2. 계약 생성
echo "📝 Generating contracts..."
node scripts/generate-contract.js $MODULE_NAME

# 3. 어댑터 생성
echo "🔧 Creating adapter..."
node scripts/create-adapter.js $MODULE_NAME

# 4. 코드 변환
echo "✨ Applying codemods..."
node scripts/apply-codemods.js $MODULE_NAME

# 5. 검증
echo "✅ Validating migration..."
npm run validate:module $MODULE_NAME

echo "🎉 Migration complete!"
```

### 테스트 예제

#### 계약 테스트
```typescript
// packages/contracts/__tests__/your-module.test.ts
import { describe, it, expect } from 'vitest';
import { YourModuleSchema } from '../schemas/your-module';

describe('YourModule Contract', () => {
  it('should validate correct props', () => {
    const validProps = {
      config: {
        endpoint: 'https://api.example.com'
      },
      data: [
        { id: '1', content: 'Test' }
      ],
      actions: {
        process: async (input: string) => {}
      }
    };
    
    expect(() => 
      YourModuleSchema.parse(validProps)
    ).not.toThrow();
  });
  
  it('should reject invalid props', () => {
    const invalidProps = {
      config: {
        endpoint: 'not-a-url'
      }
    };
    
    expect(() => 
      YourModuleSchema.parse(invalidProps)
    ).toThrow();
  });
});
```

#### UI 컴포넌트 테스트
```typescript
// packages/ui-kit/__tests__/Button.test.tsx
import { render, fireEvent } from '@testing-library/react';
import { UiButton } from '../components/Button';

describe('UiButton', () => {
  it('should render correctly', () => {
    const { getByText } = render(
      <UiButton>Click me</UiButton>
    );
    
    expect(getByText('Click me')).toBeInTheDocument();
  });
  
  it('should handle clicks', () => {
    const handleClick = vi.fn();
    const { getByText } = render(
      <UiButton onClick={handleClick}>Click me</UiButton>
    );
    
    fireEvent.click(getByText('Click me'));
    expect(handleClick).toHaveBeenCalled();
  });
});
```

---

# 문제 해결 가이드

## 🔧 Content Engine Pro - 문제 해결 가이드

### 일반적인 문제

#### 1. 포트 충돌
**문제**: "Port 3200 is already in use"

**해결방법**:
```bash
# 포트 사용 프로세스 확인
lsof -i :3200

# 프로세스 종료
kill -9 [PID]

# 또는 다른 포트 사용
PORT=3300 npm run dev
```

#### 2. Tailwind CSS 버전 문제
**문제**: Tailwind v4 구문 오류

**해결방법**:
```bash
# Tailwind v3 검증
npm run verify:tailwind

# package.json 확인
"tailwindcss": "^3.4.17"  # v4 아님!

# 강제 재설치
npm uninstall tailwindcss
npm install tailwindcss@^3.4.17
```

#### 3. Gemini API 오류
**문제**: "API key not valid"

**해결방법**:
```bash
# .env.local 확인
VITE_GEMINI_API_KEY=your_actual_key

# 환경 변수 재로드
npm run dev
```

#### 4. 모듈 import 오류
**문제**: "Module not found"

**해결방법**:
```typescript
// tsconfig.json paths 확인
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@/packages/*": ["./packages/*"]
    }
  }
}
```

### 마이그레이션 문제

#### 1. 계약 검증 실패
**문제**: "Contract validation failed"

**해결방법**:
```typescript
// 스키마 확인
const schema = z.object({
  // 필수 필드 추가
  required: z.string(),
  // optional() 사용
  optional: z.string().optional()
});
```

#### 2. 어댑터 변환 오류
**문제**: "Adapter transformation failed"

**해결방법**:
```bash
# 수동 어댑터 생성
cd packages/adapters
npm run create:manual YourModule

# 로그 확인
cat logs/adapter-errors.log
```

#### 3. Codemod 실패
**문제**: "Codemod execution failed"

**해결방법**:
```bash
# 개별 codemod 실행
npx jscodeshift -t packages/codemods/remove-v4.js target-file.tsx

# 수동 변환
# @theme → 제거
# CSS 변수 → Tailwind 클래스
```

### 성능 문제

#### 1. 빌드 속도 느림
**해결방법**:
```javascript
// vite.config.ts
export default {
  build: {
    // 청크 크기 최적화
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          gemini: ['@google/generativeai']
        }
      }
    }
  }
};
```

#### 2. 런타임 성능
**해결방법**:
```typescript
// 레이지 로딩 사용
const Module = lazy(() => import('./Module'));

// 메모이제이션
const expensive = useMemo(() => calculate(), [deps]);

// 디바운싱
const debouncedSearch = debounce(search, 300);
```

### 개발 환경 문제

#### 1. TypeScript 오류
**해결방법**:
```bash
# 타입 재생성
npm run generate:types

# tsconfig 확인
{
  "compilerOptions": {
    "strict": true,
    "skipLibCheck": true
  }
}
```

#### 2. ESLint 경고
**해결방법**:
```bash
# 자동 수정
npm run lint:fix

# 규칙 비활성화 (필요시)
// eslint-disable-next-line
```

#### 3. 환경 변수 누락
**해결방법**:
```bash
# 체크 스크립트 실행
node scripts/check-env.js

# .env.example 참조
cp .env.example .env.local
```

### 배포 문제

#### 1. Vercel 빌드 실패
**해결방법**:
```json
// vercel.json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "installCommand": "npm install --legacy-peer-deps"
}
```

#### 2. 환경 변수 설정
**해결방법**:
- Vercel 대시보드 → Settings → Environment Variables
- VITE_ 접두사 필수
- 재배포 필요

### 디버깅 팁

#### 로그 레벨 설정
```typescript
// utils/logger.ts
const LOG_LEVEL = process.env.NODE_ENV === 'development' ? 'debug' : 'error';

export const logger = {
  debug: LOG_LEVEL === 'debug' ? console.log : () => {},
  error: console.error
};
```

#### React DevTools 사용
```typescript
// 컴포넌트 디버깅
if (process.env.NODE_ENV === 'development') {
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__.onCommitFiberRoot = 
    (id, root) => console.log('Render:', root);
}
```

#### 네트워크 디버깅
```typescript
// API 요청 인터셉터
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL
});

apiClient.interceptors.request.use(request => {
  console.log('Request:', request);
  return request;
});

apiClient.interceptors.response.use(
  response => {
    console.log('Response:', response);
    return response;
  },
  error => {
    console.error('Error:', error);
    return Promise.reject(error);
  }
);
```

### 긴급 복구

#### 전체 리셋
```bash
# 의존성 초기화
rm -rf node_modules package-lock.json
npm install

# 캐시 삭제
npm cache clean --force

# 빌드 파일 삭제
rm -rf dist .turbo

# 재시작
npm run dev
```

#### Git 복구
```bash
# 변경사항 되돌리기
git stash
git checkout main
git pull origin main

# 특정 커밋으로 복구
git reset --hard [commit-hash]
```

---

## 📋 Notion 가져오기 안내

### Notion에서 이 문서를 가져오는 방법:

1. **Notion 열기**
   - Notion 앱 또는 웹 버전 열기
   - 원하는 워크스페이스 선택

2. **가져오기 실행**
   - 좌측 사이드바에서 "Import" 클릭
   - 또는 페이지에서 "/" 입력 후 "Import" 선택

3. **마크다운 파일 선택**
   - "Markdown & CSV" 옵션 선택
   - 이 파일 (`NOTION_IMPORT.md`) 업로드

4. **구조 설정**
   - Notion이 자동으로 페이지 계층 구조 생성
   - 각 섹션이 하위 페이지로 변환됨

5. **커스터마이징**
   - 이모지 추가
   - 페이지 아이콘 설정
   - 데이터베이스로 변환 (필요시)

### 💡 팁
- 코드 블록은 Notion에서 자동으로 구문 강조됨
- 테이블은 Notion 테이블로 자동 변환
- 체크리스트는 To-do 블록으로 변환

---

생성일: 2025-08-31
프로젝트: Content Engine Pro
버전: 1.0.0
# 데이터베이스 설정 가이드

## 옵션 1: SQLite + Prisma (추천) ⭐

### 장점
- 설치 간단 (파일 기반, 서버 불필요)
- TypeScript 지원 완벽
- 자동 마이그레이션
- ORM으로 쿼리 작성 쉬움

### 설치
```bash
npm install prisma @prisma/client
npx prisma init --datasource-provider sqlite
```

### 스키마 예시 (prisma/schema.prisma)
```prisma
model Prompt {
  id          String   @id @default(cuid())
  name        String
  description String
  promptText  String
  category    String
  userId      String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Content {
  id              String   @id @default(cuid())
  topic           String
  seoKeyword      String?
  status          String
  contentHTML     String
  wordpressUrl    String?
  userId          String
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}
```

### 사용법
```typescript
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

// 프롬프트 저장
const prompt = await prisma.prompt.create({
  data: {
    name: 'Blog Post Template',
    description: 'SEO optimized blog post',
    promptText: '...',
    category: 'BLOG',
    userId: 'user-123'
  }
})

// 조회
const prompts = await prisma.prompt.findMany({
  where: { userId: 'user-123' }
})
```

---

## 옵션 2: IndexedDB (브라우저 내장) 

### 장점
- 설치 불필요
- 브라우저에 내장
- 오프라인 작동
- 대용량 데이터 저장 가능

### 설치
```bash
npm install dexie  # IndexedDB wrapper
npm install dexie-react-hooks  # React hooks
```

### 사용법
```typescript
// db.ts
import Dexie, { Table } from 'dexie';

export interface Prompt {
  id?: number;
  name: string;
  description: string;
  promptText: string;
  category: string;
  userId: string;
  createdAt: Date;
}

class AppDatabase extends Dexie {
  prompts!: Table<Prompt>;
  contents!: Table<Content>;

  constructor() {
    super('ContentEngineDB');
    this.version(1).stores({
      prompts: '++id, name, category, userId',
      contents: '++id, topic, status, userId'
    });
  }
}

export const db = new AppDatabase();

// 사용
await db.prompts.add({
  name: 'Template',
  description: '...',
  promptText: '...',
  category: 'BLOG',
  userId: 'user-123',
  createdAt: new Date()
});
```

---

## 옵션 3: Supabase (이미 설정되어 있음)

프로젝트에 이미 Supabase가 설정되어 있습니다!

### 기존 Supabase 활용
```typescript
// 이미 있는 Supabase 클라이언트 사용
import { createSupabaseClient } from '@/utils/supabase/client'

const supabase = await createSupabaseClient()

// 프롬프트 테이블 생성 (SQL)
```

### SQL 마이그레이션
```sql
-- Prompts 테이블
CREATE TABLE prompts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  name TEXT NOT NULL,
  description TEXT,
  prompt_text TEXT NOT NULL,
  category TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS 정책
ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own prompts" ON prompts
  FOR ALL USING (auth.uid() = user_id);

-- Contents 테이블
CREATE TABLE contents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  topic TEXT NOT NULL,
  seo_keyword TEXT,
  status TEXT DEFAULT 'draft',
  content_html TEXT,
  wordpress_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE contents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own contents" ON contents
  FOR ALL USING (auth.uid() = user_id);
```

### 사용법
```typescript
// 프롬프트 저장
const { data, error } = await supabase
  .from('prompts')
  .insert({
    name: 'Template',
    description: '...',
    prompt_text: '...',
    category: 'BLOG',
    user_id: user.id
  })

// 조회
const { data: prompts } = await supabase
  .from('prompts')
  .select('*')
  .eq('user_id', user.id)
```

---

## 추천 순위

### 1. **Supabase 사용** (이미 설정됨) ⭐⭐⭐
- ✅ 이미 프로젝트에 설정되어 있음
- ✅ 실시간 동기화
- ✅ 백업 자동화
- ✅ 여러 기기에서 접속 가능
- ❌ 인터넷 연결 필요

### 2. **SQLite + Prisma** (로컬 우선) ⭐⭐
- ✅ 완전 오프라인
- ✅ 빠른 속도
- ✅ TypeScript 지원 최고
- ❌ 단일 기기만

### 3. **IndexedDB** (브라우저만) ⭐
- ✅ 설치 불필요
- ✅ 브라우저 내장
- ❌ 브라우저 데이터 삭제시 손실

---

## 빠른 시작: Supabase 테이블 생성

Supabase Dashboard에서:
1. SQL Editor 열기
2. 위의 SQL 코드 실행
3. 앱에서 바로 사용

또는 자동 생성 스크립트 실행:
```bash
npm run setup:db
```
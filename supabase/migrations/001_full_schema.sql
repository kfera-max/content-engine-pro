-- ============================================
-- 병원 통합 관리 시스템 - Supabase 전체 스키마
-- ============================================

-- 1. PROMPTS 테이블 (프롬프트 관리)
-- ============================================
CREATE TABLE IF NOT EXISTS prompts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  prompt_text TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('BLOG', 'EMAIL', 'SOCIAL', 'VIDEO', 'PRODUCT', 'SHORTS', 'IMAGE', 'NAVER')),
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. USER_SETTINGS 테이블 (사용자별 설정)
-- ============================================
CREATE TABLE IF NOT EXISTS user_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  
  -- Content Generation Settings
  content_language TEXT DEFAULT 'ko',
  seo_optimization BOOLEAN DEFAULT true,
  content_length TEXT DEFAULT 'medium',
  tone_style TEXT DEFAULT 'professional',
  
  -- AI Model Settings
  ai_model TEXT DEFAULT 'gpt-4o-mini',
  ai_temperature DECIMAL(2,1) DEFAULT 0.7,
  max_tokens INTEGER DEFAULT 2000,
  
  -- Selected Prompt IDs
  selected_prompts JSONB DEFAULT '{}',
  
  -- Other Preferences
  preferences JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. SYSTEM_SETTINGS 테이블 (시스템 전역 설정)
-- ============================================
CREATE TABLE IF NOT EXISTS system_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  setting_key TEXT NOT NULL,
  setting_value JSONB NOT NULL,
  is_encrypted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, setting_key)
);

-- 4. WORDPRESS_ACCOUNTS 테이블 (워드프레스 계정)
-- ============================================
CREATE TABLE IF NOT EXISTS wordpress_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL,
  nickname TEXT NOT NULL,
  website_url TEXT NOT NULL,
  username TEXT NOT NULL,
  app_password_encrypted TEXT NOT NULL, -- 암호화 저장
  is_active BOOLEAN DEFAULT true,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. SCHEDULES 테이블 (스케줄 설정)
-- ============================================
CREATE TABLE IF NOT EXISTS schedules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  schedule_id TEXT NOT NULL,
  title TEXT NOT NULL,
  is_active BOOLEAN DEFAULT false,
  frequency TEXT CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  time_of_day TIME,
  day_of_week INTEGER, -- 0-6 for weekly
  day_of_month INTEGER, -- 1-31 for monthly
  platforms JSONB DEFAULT '[]', -- ['wordpress', 'notion', etc]
  settings JSONB DEFAULT '{}',
  last_run_at TIMESTAMPTZ,
  next_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. AI_CONSULTANT_SETTINGS 테이블 (AI 컨설턴트 설정)
-- ============================================
CREATE TABLE IF NOT EXISTS ai_consultant_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  fixed_info JSONB DEFAULT '{}',
  prompt_template TEXT,
  website_urls JSONB DEFAULT '[]',
  blog_urls JSONB DEFAULT '[]',
  knowledge_base JSONB DEFAULT '{}',
  response_style TEXT DEFAULT 'professional',
  auto_crawl_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. CONTENTS 테이블 (생성된 콘텐츠)
-- ============================================
CREATE TABLE IF NOT EXISTS contents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  seo_keyword TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  content_html TEXT,
  content_json JSONB,
  wordpress_url TEXT,
  notion_page_id TEXT,
  platforms_published JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  published_at TIMESTAMPTZ
);

-- 8. BACKUP_LOGS 테이블 (백업 로그)
-- ============================================
CREATE TABLE IF NOT EXISTS backup_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  backup_type TEXT CHECK (backup_type IN ('manual', 'scheduled', 'auto')),
  destination TEXT CHECK (destination IN ('notion', 'local', 'cloud')),
  status TEXT CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
  tables_backed_up JSONB DEFAULT '[]',
  record_count INTEGER,
  error_message TEXT,
  notion_database_id TEXT,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ============================================
-- RLS (Row Level Security) 정책
-- ============================================

-- Enable RLS on all tables
ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE wordpress_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_consultant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE backup_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies: 사용자는 자신의 데이터만 CRUD 가능
CREATE POLICY "Users can manage own prompts" ON prompts
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own settings" ON user_settings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own system settings" ON system_settings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own wordpress accounts" ON wordpress_accounts
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own schedules" ON schedules
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own ai settings" ON ai_consultant_settings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own contents" ON contents
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own backup logs" ON backup_logs
  FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- 인덱스 (성능 최적화)
-- ============================================
CREATE INDEX idx_prompts_user_category ON prompts(user_id, category);
CREATE INDEX idx_user_settings_user ON user_settings(user_id);
CREATE INDEX idx_system_settings_user_key ON system_settings(user_id, setting_key);
CREATE INDEX idx_wordpress_accounts_user ON wordpress_accounts(user_id);
CREATE INDEX idx_schedules_user_active ON schedules(user_id, is_active);
CREATE INDEX idx_contents_user_status ON contents(user_id, status);
CREATE INDEX idx_backup_logs_user_status ON backup_logs(user_id, status);

-- ============================================
-- 트리거 함수: updated_at 자동 업데이트
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- 트리거 생성
CREATE TRIGGER update_prompts_updated_at BEFORE UPDATE ON prompts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wordpress_accounts_updated_at BEFORE UPDATE ON wordpress_accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_schedules_updated_at BEFORE UPDATE ON schedules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_consultant_settings_updated_at BEFORE UPDATE ON ai_consultant_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contents_updated_at BEFORE UPDATE ON contents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 기본 프롬프트 삽입 (시스템 기본값)
-- ============================================
INSERT INTO prompts (user_id, name, description, prompt_text, category, is_default) VALUES
  (NULL, 'informational', '정보 제공형 (Informational/How-to)', 'Act as an expert on the topic and write a detailed, step-by-step guide...', 'BLOG', true),
  (NULL, 'review', '리뷰/후기형 (Review)', 'Write a balanced and in-depth review...', 'BLOG', true),
  (NULL, 'personal_story', '개인적인 이야기/에세이형', 'Write a compelling personal narrative...', 'BLOG', true),
  (NULL, 'professional_informative', '전문적 정보제공 스타일', 'Generate professional and informative social media posts...', 'SOCIAL', true),
  (NULL, 'dynamic_fast_paced', '역동적이고 빠른 템포', 'Write a script for a fast-paced, dynamic short video...', 'SHORTS', true)
ON CONFLICT DO NOTHING;
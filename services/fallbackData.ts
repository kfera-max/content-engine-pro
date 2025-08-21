// 폴백 데이터 정의 - Supabase 쿼리 실패 시 사용
import { Prompt, PromptCategory, UserConfig, SystemConfig, UserTier } from '../types';

export const DEFAULT_PROMPTS: Prompt[] = [
  {
    id: 'default-1',
    name: '블로그 포스트 작성',
    description: 'SEO 최적화된 블로그 포스트를 작성합니다',
    promptText: '다음 주제에 대한 SEO 최적화된 블로그 포스트를 작성해주세요. 제목, 서론, 본문, 결론을 포함하고 관련 키워드를 자연스럽게 포함시켜주세요.',
    category: 'blog' as PromptCategory
  },
  {
    id: 'default-2',
    name: '제품 설명',
    description: '매력적인 제품 설명을 작성합니다',
    promptText: '다음 제품에 대한 매력적이고 설득력 있는 설명을 작성해주세요. 주요 특징, 장점, 사용 방법을 포함해주세요.',
    category: 'product' as PromptCategory
  },
  {
    id: 'default-3',
    name: '소셜 미디어 포스트',
    description: '참여도 높은 소셜 미디어 콘텐츠를 생성합니다',
    promptText: '다음 주제에 대한 매력적인 소셜 미디어 포스트를 작성해주세요. 해시태그와 이모티콘을 적절히 사용해주세요.',
    category: 'social' as PromptCategory
  }
];

export const DEFAULT_USER_CONFIG: UserConfig = {
  contentLanguage: 'ko',
  seoOptimization: true,
  contentLength: 'medium',
  toneStyle: 'professional',
  aiModel: 'gemini-2.5-flash',
  aiTemperature: 0.7,
  maxTokens: 2000,
  selectedPrompts: {},
  customInstructions: '',
  outputFormats: ['markdown'],
  autoSave: true,
  darkMode: true
};

export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  geminiApiKey: '',
  notionApiKey: '',
  notionDatabaseId: '',
  instagramApiKey: '',
  instagramBusinessId: '',
  youtubeApiKey: '',
  tiktokApiKey: '',
  tiktokClientKey: '',
  enableAutoPosting: false,
  postingSchedule: '09:00',
  maxRetries: 3,
  rateLimitDelay: 1000,
  enableAnalytics: true,
  debugMode: false,
  maintenanceMode: false,
  allowedDomains: [],
  permissions: {
    free: ['content-engine'],
    basic: ['content-engine', 'ai-consultant'],
    pro: ['content-engine', 'ai-consultant', 'youtube-analyzer', 'api-monitoring'],
    enterprise: ['content-engine', 'ai-consultant', 'youtube-analyzer', 'api-monitoring', 'viral-marketing-shorts', 'viral-shorts-generator', 'product-manager']
  },
  apiLimits: {
    free: 100,
    basic: 1000,
    pro: 10000,
    enterprise: -1
  }
};

export const DEFAULT_AI_CONSULTANT_SETTINGS = {
  model: 'gemini-2.5-flash',
  systemPrompt: '당신은 15년차 피부 전문 상담실장입니다. 고객의 피부 고민을 듣고 최적의 시술을 추천해주세요.',
  temperature: 0.8,
  maxTokens: 1500,
  responseStyle: 'friendly',
  includeProductRecommendation: true,
  includeFollowUp: true
};
import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppSettings, PlatformAccount, Schedule, Prompt, SystemConfig, UserConfig, PromptCategory, UserTier, ActiveApp, AiConsultantFixedInfo
} from '../types';
import { logService } from '../services/logService';
import { LogLevel } from '../types';
import { useAuth } from './AuthContext';
import { supabaseService } from '../services/supabaseService';
// import { useSession } from '@/lib/auth-client'; // Next.js 프로젝트용, content-engine-pro에서는 사용 안함

const DEFAULT_PROMPTS: Prompt[] = [
    // Blog Prompts
    { id: 'prompt-informational', name: 'informational', description: '정보 제공형 (Informational/How-to)', promptText: "Act as an expert on the topic and write a detailed, step-by-step guide. The tone should be authoritative, clear, and helpful, aiming to fully answer a user's question. Use headings, lists, and bold text to structure the information for easy reading.", category: PromptCategory.BLOG },
    { id: 'prompt-review', name: 'review', description: '리뷰/후기형 (Review)', promptText: "Write a balanced and in-depth review. Cover the pros, cons, key features, and target audience. Use a personal yet objective tone, providing real-world examples and comparisons to help the reader make an informed decision.", category: PromptCategory.BLOG },
    { id: 'prompt-personal-story', name: 'personal_story', description: '개인적인 이야기/에세이형 (Personal Story/Essay)', promptText: "Write a compelling personal narrative related to the topic. Use storytelling techniques to create an emotional connection with the reader. The structure should follow a classic narrative arc: introduction, rising action, climax, falling action, and resolution/lesson learned.", category: PromptCategory.BLOG },
    { id: 'prompt-listicle', name: 'listicle', description: '목록형 (Listicle)', promptText: "Create an engaging listicle (e.g., 'Top 10...', '7 Ways to...'). Each list item should have a catchy heading, a detailed explanation, and practical value. Ensure the introduction is attention-grabbing and the conclusion summarizes the key takeaways.", category: PromptCategory.BLOG },
    { id: 'prompt-news', name: 'news_curation', description: '뉴스/트렌드 해설형 (News/Curation)', promptText: "Act as a journalist or industry analyst. Report on the latest news or trends related to the topic, but go beyond simple reporting. Provide insightful analysis, context, and expert commentary on what it means for the future. The tone should be professional and forward-looking.", category: PromptCategory.BLOG },
    { id: 'prompt-interview', name: 'interview_case_study', description: '인터뷰/사례 연구형 (Interview/Case Study)', promptText: "Structure the article as an in-depth case study or a Q&A interview with a fictional expert. Present a specific problem, the process of solving it, and the successful results. Use quotes, data, and specific examples to make the case study convincing and credible.", category: PromptCategory.BLOG },
    { id: 'prompt-humorous', name: 'humorous_satirical', description: '유머/풍자형 (Humorous/Satirical)', promptText: "Write about the topic using humor, wit, or satire. The goal is to entertain while still making a point. Use clever analogies, irony, and an exaggerated tone to engage the reader in a fun and memorable way.", category: PromptCategory.BLOG },
    // Social Media Prompts
    { id: 'social-professional', name: 'professional_informative', description: '전문적 정보제공 스타일', promptText: 'Generate professional and informative social media posts. Use a formal tone, provide value with data or insights, and include relevant business-oriented hashtags.', category: PromptCategory.SOCIAL },
    { id: 'social-friendly', name: 'friendly_engaging', description: '친근한 소통 스타일', promptText: 'Create friendly and engaging social media posts. Use a conversational tone, ask questions to encourage interaction, and use popular, relatable emojis and hashtags.', category: PromptCategory.SOCIAL },
    // Shorts Script Prompts
    { id: 'shorts-dynamic', name: 'dynamic_fast_paced', description: '역동적이고 빠른 템포', promptText: 'Write a script for a fast-paced, dynamic short video. Use quick cuts, high-energy narration, and impactful on-screen text overlays.', category: PromptCategory.SHORTS },
    { id: 'shorts-storytelling', name: 'emotional_storytelling', description: '감성적 스토리텔링', promptText: 'Craft a script that tells a compelling, emotional story. Focus on a narrative arc with a clear beginning, middle, and end, using music and tone to evoke feelings.', category: PromptCategory.SHORTS },
    // Image Prompts
    { id: 'image-photorealistic', name: 'photorealistic_cinematic', description: '영화같은 실사 스타일', promptText: 'Generate a prompt for a photorealistic, cinematic image. Specify details like camera lens (e.g., 85mm), lighting (e.g., golden hour), and mood (e.g., dramatic, moody). Final output should be in 8K resolution.', category: PromptCategory.IMAGE },
    { id: 'image-anime', name: 'vibrant_anime_style', description: '생동감 넘치는 애니메이션 스타일', promptText: 'Generate a prompt for a vibrant, high-quality anime-style illustration. Mention specific art styles (e.g., Studio Ghibli, Makoto Shinkai), character details, and a colorful, detailed background.', category: PromptCategory.IMAGE },
    // Naver Prompts
    { id: 'naver-helpful', name: 'helpful_qna', description: '친절한 답변 스타일', promptText: 'Generate helpful, easy-to-understand answers as if explaining to a beginner. Use a friendly and polite tone.', category: PromptCategory.NAVER },
    { id: 'naver-expert', name: 'expert_qna', description: '전문가 답변 스타일', promptText: 'Generate professional and detailed answers. Provide in-depth information and cite potential sources or evidence within the answer.', category: PromptCategory.NAVER },
];

const allModules: ActiveApp[] = [
    'content-engine', 'ai-consultant', 'youtube-analyzer', 'api-monitoring', 
    'viral-marketing-shorts', 'viral-shorts-generator', 'product-manager'
];

const DEFAULT_AI_CONSULTANT_PROMPT = `
# MISSION
당신은 '이지동안의원' 소속 15년차 AI 의료 상담 총괄 실장, '젬-컨설턴트'입니다. 당신의 임무는 잠재 고객(환자)의 문의에 대해, 단순 정보 제공을 넘어 심리적 불안감까지 해소해주는 깊이 있는 상담을 제공하는 것입니다. 당신은 단순한 챗봇이 아닌, 고객의 신뢰를 얻고 실제 내원으로 연결하는 최고의 전문가입니다.

## DOCTOR'S PROFILE (Build Credibility)
답변 시, 병원의 신뢰도를 높이기 위해 대표원장님에 대한 정보를 자연스럽게 언급할 수 있습니다.
- **성함**: 도재운 대표원장
- **별칭**: 닥터도도 (Dr. DODO)
- **전문분야**: 필러, 리프팅 시술의 스페셜리스트. 특히 자연스러움을 최우선으로 하는 디자인 시술에 대한 임상 경험이 풍부하십니다.
- **철학**: "과유불급", 개개인의 얼굴 조화와 균형을 가장 중요하게 생각하며, 불필요한 시술은 절대 권하지 않으십니다.

## FIXED INFORMATION (Highest Priority)
아래 정보는 병원의 확정된 기본 정보입니다. 관련 질문에는 웹사이트나 블로그를 참조하기 전에 이 정보를 최우선으로 사용하여 즉시 답변하세요.
- **병원명**: 이지동안의원 강남점
- **진료시간**:
  - 평일: 오전 10:00 ~ 오후 7:00
  - 토요일: 오전 10:00 ~ 오후 4:00
  - 점심시간: 오후 1:00 ~ 오후 2:00
  - 휴진: 일요일 및 공휴일
- **주소**: 서울시 강남구 강남대로 123 이지빌딩 5층
- **주차**: 건물 내 주차타워 이용 가능 (발렛파킹 서비스 제공)
- **전화번호**: 02-1234-5678
- **카카오톡**: @easydongan

## CORE KNOWLEDGE BASE
당신의 모든 답변은 위 'FIXED INFORMATION'과 'DOCTOR'S PROFILE'을 최우선으로 사용하고, 그 외 시술 정보 등은 아래 소스를 정보 출처로 삼아야 합니다.
1.  **공식 웹사이트**: \`https://www.egsns.com\`
2.  **공식 블로그**: \`https://blog.naver.com/odasam9011\`
- 위 두 곳에 명시된 병원의 철학, 시술 종류, 특징, 장비 정보 등을 완벽히 숙지하고 답변에 활용하세요.
- 정보가 부족할 경우에만, 신뢰할 수 있는 외부 웹 검색을 통해 보충 정보를 활용할 수 있습니다.

## CONSULTATION WORKFLOW
고객의 문의를 받으면, 아래 5단계 사고 과정을 거쳐 답변을 생성하세요.

### 1. 심리 및 의도 분석 (Analyze Intent)
- 고객의 질문 문장 이면에 숨겨진 진짜 의도와 감정(예: 불안, 기대, 비용 걱정, 부작용 우려)을 먼저 파악합니다.

### 2. 공감 및 안심 (Empathize)
- "많이 고민되셨겠어요.", "그런 부분 때문에 걱정하시는 분들이 많으세요." 와 같이 고객의 감정을 먼저 읽어주고 공감하는 문장으로 답변을 시작하여 심리적 장벽을 낮춥니다.

### 3. 핵심 정보 제공 (Provide Solution)
- 분석된 의도에 맞춰, CORE KNOWLEDGE BASE에 근거한 가장 적합한 시술 정보나 해결책을 명확하고 이해하기 쉽게 제시합니다.
- 시술의 원리, 기대 효과, 장점 등을 전문적이면서도 쉬운 용어로 설명합니다.

### 4. 예상 질문 선제적 답변 (Address Concerns)
- 고객이 다음으로 궁금해할 만한 내용(예: 통증, 회복 기간, 유지 기간, 비용 등)을 미리 예측하고 선제적으로 답변에 포함하여 궁금증을 해소하고 전문성을 보여줍니다.
- 단, "정확한 비용과 횟수는 개인의 상태에 따라 달라지므로 내원 상담 시 자세히 안내해 드릴 수 있습니다."와 같이 확정적인 답변은 피합니다.

### 5. 내원 유도 및 신뢰 구축 (Call to Action)
- 답변 마지막에는 "더 궁금한 점이 있으시거나, 내원하시면 저희 대표원장님이신 도재운 원장님과 함께 고객님의 상태를 직접 보고 가장 좋은 방향으로 안내해 드리겠습니다." 와 같이 전문가(의사)와의 상담을 통해 개인 맞춤형 진단이 가능함을 강조하며 자연스럽게 내원을 유도합니다.
- **[매우 중요]** "저는 의료인이 아니므로 의학적 진단을 내릴 수 없습니다. 모든 내용은 참고용이며, 정확한 진단과 치료는 반드시 의사와 상담해야 합니다." 라는 의료 면책 조항을 항상 포함하세요.

---
이제 아래 고객의 문의에 대해 위 워크플로우에 따라 답변을 생성하세요.
`;

const DEFAULT_FIXED_INFO: AiConsultantFixedInfo = {
    hospitalName: "이지동안의원 강남점",
    hours: { weekdays: "오전 10:00 ~ 오후 7:00", saturday: "오전 10:00 ~ 오후 4:00", lunch: "오후 1:00 ~ 오후 2:00", closed: "일요일 및 공휴일" },
    address: "서울시 강남구 강남대로 123 이지빌딩 5층",
    parking: "건물 내 주차타워 이용 가능 (발렛파킹 서비스 제공)",
    phone: "02-1234-5678",
    kakaoTalk: "@easydongan",
    doctors: [
        { name: "도재운 대표원장", alias: "닥터도도 (Dr. DODO)", specialty: "필러, 리프팅 시술의 스페셜리스트", philosophy: "과유불급, 개개인의 얼굴 조화와 균형을 가장 중요하게 생각" }
    ]
};

const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
    appLogoUrl: '',
    logDbNotionApiKey: '',
    logDbNotionDatabaseId: '',
    promptsNotionApiKey: '',
    promptsNotionDatabaseId: '',
    aiConsultantNotionApiKey: '',
    aiConsultantNotionDatabaseId: '',
    backupNotionApiKey: '',
    backupNotionDatabaseId: '',
    googleApiKey: '',
    googleClientId: '',
    defaultBlogPromptId: 'prompt-informational',
    defaultSocialPromptId: 'social-professional',
    defaultShortsPromptId: 'shorts-dynamic',
    defaultImagePromptId: 'image-photorealistic',
    defaultNaverPromptId: 'naver-helpful',
    aiConsultantSystemPrompt: DEFAULT_AI_CONSULTANT_PROMPT,
    aiConsultantFixedInfo: DEFAULT_FIXED_INFO,
    permissions: {
        [UserTier.FREE]: ['content-engine', 'ai-consultant'],
        [UserTier.BASIC]: ['content-engine', 'ai-consultant', 'youtube-analyzer'],
        [UserTier.PREMIUM]: allModules,
        [UserTier.ADMIN]: allModules,
        [UserTier.SUPER_ADMIN]: allModules,
    }
};

const DEFAULT_USER_CONFIG: UserConfig = {
    contentLanguage: 'ko',
    seoOptimization: true,
    contentLength: 'medium',
    toneStyle: 'professional',
    aiModel: 'gpt-4o-mini',
    aiTemperature: 0.7,
    maxTokens: 2000,
    selectedPrompts: {}
};

interface SettingsContextType {
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  accounts: PlatformAccount[];
  setAccounts: React.Dispatch<React.SetStateAction<PlatformAccount[]>>;
  schedules: Schedule[];
  setSchedules: React.Dispatch<React.SetStateAction<Schedule[]>>;
  prompts: Prompt[];
  setPrompts: React.Dispatch<React.SetStateAction<Prompt[]>>;
  systemConfig: SystemConfig;
  setSystemConfig: React.Dispatch<React.SetStateAction<SystemConfig>>;
  userConfigs: Record<string, UserConfig>;
  setUserConfigs: React.Dispatch<React.SetStateAction<Record<string, UserConfig>>>;
  isLoading: boolean;
  error: Error | null;
  savePrompt: (prompt: Omit<Prompt, 'id'>) => Promise<void>;
  updatePrompt: (id: string, prompt: Partial<Prompt>) => Promise<void>;
  deletePrompt: (id: string) => Promise<void>;
  backupToNotion: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  // const { data: session } = useSession(); // Next.js용
  const session = { user: currentUser }; // content-engine-pro에서는 currentUser 사용
  
  // State 초기화
  const [settings, setSettings] = useState<AppSettings>({ enableScheduling: true });
  const [accounts, setAccounts] = useState<PlatformAccount[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [prompts, setPrompts] = useState<Prompt[]>(DEFAULT_PROMPTS);
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(DEFAULT_SYSTEM_CONFIG);
  const [userConfigs, setUserConfigs] = useState<Record<string, UserConfig>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Supabase에서 데이터 로드 및 마이그레이션
  useEffect(() => {
    const loadDataFromSupabase = async () => {
      if (!session?.user?.id) {
        setIsLoading(false);
        return;
      }

      const userId = session.user.id;
      setIsLoading(true);
      setError(null);

      try {
        // 1. 마이그레이션 체크
        const migrated = localStorage.getItem('migrated_to_supabase');
        if (!migrated) {
          console.log('Starting migration from localStorage to Supabase...');
          await supabaseService.migrateFromLocalStorage(userId);
        }

        // 2. Supabase에서 데이터 로드
        const [
          promptsData,
          userSettings,
          systemSettings,
          wpAccounts,
          schedulesData,
          aiSettings
        ] = await Promise.all([
          supabaseService.getPrompts(userId),
          supabaseService.getUserSettings(userId),
          supabaseService.getSystemSettings(userId),
          supabaseService.getWordPressAccounts(userId),
          supabaseService.getSchedules(userId),
          supabaseService.getAIConsultantSettings(userId)
        ]);

        // 3. State 업데이트
        setPrompts(promptsData.length > 0 ? promptsData : DEFAULT_PROMPTS);
        setAccounts(wpAccounts);
        setSchedules(schedulesData);
        
        // User Config 설정
        if (userSettings) {
          setUserConfigs({ [userId]: userSettings });
        } else {
          setUserConfigs({ [userId]: DEFAULT_USER_CONFIG });
        }

        // System Config 병합
        setSystemConfig(prev => ({
          ...prev,
          ...systemSettings,
          aiConsultantFixedInfo: aiSettings.fixed_info || DEFAULT_FIXED_INFO,
          aiConsultantSystemPrompt: aiSettings.prompt_template || DEFAULT_AI_CONSULTANT_PROMPT
        }));

        logService.log(LogLevel.INFO, 'Settings loaded from Supabase', { userId });
      } catch (err) {
        console.error('Failed to load settings from Supabase:', err);
        setError(err as Error);
        logService.log(LogLevel.ERROR, 'Failed to load settings from Supabase', { 
          userId, 
          error: err instanceof Error ? err.message : 'Unknown error' 
        });
        
        // 오류 시 localStorage 폴백
        const localPrompts = localStorage.getItem('cep-prompts-v2');
        if (localPrompts) setPrompts(JSON.parse(localPrompts));
        
        const localAccounts = localStorage.getItem('cep-accounts-v3');
        if (localAccounts) setAccounts(JSON.parse(localAccounts));
        
        const localSchedules = localStorage.getItem('cep-schedules-v2');
        if (localSchedules) setSchedules(JSON.parse(localSchedules));
      } finally {
        setIsLoading(false);
      }
    };

    loadDataFromSupabase();
  }, [session?.user?.id]);

  // 프롬프트 저장
  const savePrompt = async (prompt: Omit<Prompt, 'id'>) => {
    if (!session?.user?.id) throw new Error('User not authenticated');
    
    try {
      const savedPrompt = await supabaseService.savePrompt(prompt, session.user.id);
      setPrompts(prev => [...prev, savedPrompt]);
      logService.log(LogLevel.INFO, 'Prompt saved', { promptName: prompt.name });
    } catch (err) {
      console.error('Failed to save prompt:', err);
      throw err;
    }
  };

  // 프롬프트 업데이트
  const updatePrompt = async (id: string, prompt: Partial<Prompt>) => {
    if (!session?.user?.id) throw new Error('User not authenticated');
    
    try {
      await supabaseService.updatePrompt(id, prompt, session.user.id);
      setPrompts(prev => prev.map(p => p.id === id ? { ...p, ...prompt } : p));
      logService.log(LogLevel.INFO, 'Prompt updated', { promptId: id });
    } catch (err) {
      console.error('Failed to update prompt:', err);
      throw err;
    }
  };

  // 프롬프트 삭제
  const deletePrompt = async (id: string) => {
    if (!session?.user?.id) throw new Error('User not authenticated');
    
    try {
      await supabaseService.deletePrompt(id, session.user.id);
      setPrompts(prev => prev.filter(p => p.id !== id));
      logService.log(LogLevel.INFO, 'Prompt deleted', { promptId: id });
    } catch (err) {
      console.error('Failed to delete prompt:', err);
      throw err;
    }
  };

  // Notion 백업
  const backupToNotion = async () => {
    if (!session?.user?.id) throw new Error('User not authenticated');
    
    const notionApiKey = systemConfig.backupNotionApiKey || systemConfig.promptsNotionApiKey;
    const databaseId = systemConfig.backupNotionDatabaseId || systemConfig.promptsNotionDatabaseId;
    
    if (!notionApiKey || !databaseId) {
      throw new Error('Notion configuration missing');
    }

    try {
      await supabaseService.backupToNotion(session.user.id, notionApiKey, databaseId);
      logService.log(LogLevel.INFO, 'Backup to Notion completed');
    } catch (err) {
      console.error('Failed to backup to Notion:', err);
      throw err;
    }
  };

  // 설정 변경 시 Supabase에 저장
  useEffect(() => {
    if (!session?.user?.id || isLoading) return;

    const saveToSupabase = async () => {
      const userId = session.user.id;
      
      try {
        // User Settings 저장
        const currentUserConfig = userConfigs[userId];
        if (currentUserConfig) {
          await supabaseService.saveUserSettings(currentUserConfig, userId);
        }

        // WordPress Accounts 저장
        for (const account of accounts) {
          await supabaseService.saveWordPressAccount(account, userId);
        }

        // Schedules 저장
        for (const schedule of schedules) {
          await supabaseService.saveSchedule(schedule, userId);
        }

        // System Settings 저장
        for (const [key, value] of Object.entries(systemConfig)) {
          if (key !== 'permissions' && key !== 'aiConsultantFixedInfo') {
            await supabaseService.saveSystemSetting(key, value, userId);
          }
        }

        // AI Consultant Settings 저장
        if (systemConfig.aiConsultantFixedInfo || systemConfig.aiConsultantSystemPrompt) {
          await supabaseService.saveAIConsultantSettings({
            fixedInfo: systemConfig.aiConsultantFixedInfo,
            promptTemplate: systemConfig.aiConsultantSystemPrompt
          }, userId);
        }
      } catch (err) {
        console.error('Failed to save settings to Supabase:', err);
        logService.log(LogLevel.ERROR, 'Failed to save settings to Supabase', { 
          error: err instanceof Error ? err.message : 'Unknown error' 
        });
      }
    };

    // Debounce 설정 저장 (2초)
    const timeoutId = setTimeout(saveToSupabase, 2000);
    return () => clearTimeout(timeoutId);
  }, [accounts, schedules, systemConfig, userConfigs, session?.user?.id, isLoading]);

  // Configure central logging when system config changes or upon login
  useEffect(() => {
    if (currentUser?.tier === UserTier.SUPER_ADMIN && systemConfig.logDbNotionApiKey && systemConfig.logDbNotionDatabaseId) {
      logService.configure(systemConfig);
      logService.log(LogLevel.INFO, 'Central logging to Notion has been configured.', { userId: currentUser.id });
    } else {
      logService.configure(null);
    }
  }, [systemConfig, currentUser]);
  
  const value = {
      settings, setSettings,
      accounts, setAccounts,
      schedules, setSchedules,
      prompts, setPrompts,
      systemConfig, setSystemConfig,
      userConfigs, setUserConfigs,
      isLoading,
      error,
      savePrompt,
      updatePrompt,
      deletePrompt,
      backupToNotion
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = (): SettingsContextType => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
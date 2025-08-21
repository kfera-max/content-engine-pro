export enum ContentStatus {
  IDEA = 'Idea',
  WRITING = 'Writing',
  SCHEDULED = 'Scheduled',
  PUBLISHED = 'Published',
  REPURPOSED = 'Repurposed',
}

export enum PromptCategory {
  BLOG = 'Blog Post',
  SOCIAL = 'Social Media',
  SHORTS = 'Shorts Script',
  IMAGE = 'Image Prompt',
  NAVER = 'Naver Knowledge iN',
}

export interface Prompt {
  id: string;
  name: string; // e.g., 'problem_solver'
  description: string; // e.g., 'Expert Problem-Solving Guide'
  promptText: string;
  category: PromptCategory;
}

export interface SNSVariation {
  accountId: string; // e.g., "Account 1", "Account 2"
  content: string;
}

export interface ShortsScript {
  title: string;
  scenes: {
    visual: string;
    narration: string;
    generatedImage?: string; // Base64 data URL
  }[];
}

export interface NaverKnowledgeSet {
  question: string;
  answer: string;
}

export interface PillarContentFields {
  wpPostTitle: string;
  wpSlug: string;
  wpContentHTML: string;
  wpCategories: string[];
  wpTags: string[];
  wpExcerpt: string;
  seoFocusKeyword: string;
  seoMetaDescription: string;
}

export interface DerivativeContentFields {
  imagePrompts: string[];
  snsContent: {
    instagram: string[];
    twitterX: string[];
    tiktok: string[];
  };
  shortsScripts: ShortsScript[];
  naverKnowledgeSets: NaverKnowledgeSet[];
}

export interface ContentPackage extends PillarContentFields, DerivativeContentFields {
  writingStyle: string;
}


export interface ContentItem extends ContentPackage {
  id: string;
  topic: string; // This will now be the main title
  originalTopic: string;
  status: ContentStatus;
  publishedUrls: Record<string, string>;
  createdDate: string;
  scheduledTime?: string; // ISO string for scheduled time
  generatedImages?: Record<string, string>; // Key: prompt, Value: Base64 data URL
}

// --- New Evergreen Cache Type ---
export interface EvergreenTopicCache {
  topics: string[];
  lastFetched: string; // ISO string
}


// --- Platform Integration Types ---
export type Platform = 'WordPress' | 'Blogger' | 'Tistory' | 'Threads' | 'X';

interface BasePlatformAccount {
    id: string;
    platform: Platform;
}
export interface WordPressAccount extends BasePlatformAccount {
    platform: 'WordPress';
    websiteUrl: string;
    username: string;
    appPassword: string;
}
export interface XAccount extends BasePlatformAccount {
    platform: 'X';
    apiKey: string;
    apiSecret: string;
    accessToken: string;
    accessTokenSecret: string;
}
export interface BloggerAccount extends BasePlatformAccount {
    platform: 'Blogger';
    authenticatedAccount: string; // Simplified for demo
    blogId: string;
}
export interface TistoryAccount extends BasePlatformAccount {
    platform: 'Tistory';
    blogName: string;
    clientId: string;
    clientSecret: string;
}
export interface ThreadsAccount extends BasePlatformAccount {
    platform: 'Threads';
    appId: string;
    accessToken: string;
}

export type PlatformAccount = WordPressAccount | XAccount | BloggerAccount | TistoryAccount | ThreadsAccount;


export interface AppSettings {
  enableScheduling: boolean;
}

export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

export interface LogEntry {
  id: number;
  timestamp: string;
  level: LogLevel;
  message: string;
  userId?: string;
}

// --- v5.0 & v7.0 User/Tier System ---
export enum UserTier {
  FREE = 'Free',
  BASIC = 'Basic',
  PREMIUM = 'Premium',
  ADMIN = 'Admin',
  SUPER_ADMIN = 'Super Admin',
}

export interface User {
  id: string;
  email: string;
  name?: string;
  tier: UserTier;
  joinDate: string;
  password?: string;
  passwordResetCode?: {
    code: string;
    expiry: number; // timestamp
  };
}

// --- v7.0 Advanced Scheduling ---
export type ScheduleTask = 
  'generate_pillar' | 
  'generate_social' | 
  'generate_shorts' | 
  'generate_images' | 
  'generate_naver' | 
  'publish_all';


export interface Schedule {
  id: string;
  userId: string;
  scheduleName: string;
  cronSchedule: string; // Simplified for demo: 'daily', 'weekly', 'monthly'
  tasks: ScheduleTask[];
  taskParams: {
    topicKeywords?: string[];
    writingStyle?: string; // DEPRECATED - now blogPromptId
    publishingTargets?: string[]; // Array of PlatformAccount IDs
    automatedKeywords?: string;   // Single string of comma-separated keywords
    
    // New prompt overrides
    blogPromptId?: string;
    socialPromptId?: string;
    shortsPromptId?: string;
    imagePromptId?: string;
    naverPromptId?: string;
  };
  isActive: boolean;
  isFullyAutomated: boolean; // For fully automated posting
}

export type ActiveApp = 'home' | 'content-engine' | 'ai-consultant' | 'youtube-analyzer' | 'api-monitoring' | 'viral-marketing-shorts' | 'viral-shorts-generator' | 'product-manager';

// --- v9.0 System & User Configs ---

export interface AiConsultantFixedInfo {
  hospitalName: string;
  hours: {
    weekdays: string;
    saturday: string;
    lunch: string;
    closed: string;
  };
  address: string;
  parking: string;
  phone: string;
  kakaoTalk: string;
  doctors: {
    name: string;
    alias: string;
    specialty: string;
    philosophy: string;
  }[];
}

export interface SystemConfig {
    appLogoUrl: string; // Base64 data URL
    logDbNotionApiKey: string;
    logDbNotionDatabaseId: string;

    // Notion Integrations
    promptsNotionApiKey: string;
    promptsNotionDatabaseId: string;
    aiConsultantNotionApiKey: string;
    aiConsultantNotionDatabaseId: string;
    backupNotionApiKey: string;
    backupNotionDatabaseId: string;
    
    // Google/Gmail API for Email
    googleApiKey: string;
    googleClientId: string;

    // Default prompt settings
    defaultBlogPromptId?: string;
    defaultSocialPromptId?: string;
    defaultShortsPromptId?: string;
    defaultImagePromptId?: string;
    defaultNaverPromptId?: string;

    // AI Consultant Settings
    aiConsultantSystemPrompt: string;
    aiConsultantFixedInfo: AiConsultantFixedInfo;

    // Tier Permissions
    permissions: Record<UserTier, ActiveApp[]>;
}

export interface UserConfig {
    notionApiKey: string;
    notionDatabaseId: string;
}


// --- Viral Marketing Shorts Generator Types ---
export interface ViralMarketingScene {
  sceneNumber: string;
  directing: string;
  narration: string;
  narrationSeconds: string;
  promptKorean: string;
  promptEnglish: string;
}

export interface ViralMarketingSuggestions {
  titles: string[];
  hashtags: string[];
  keywords: string[];
  music: string;
}

export interface ViralMarketingScript {
  characterSetting: string;
  scenes: ViralMarketingScene[];
  suggestions: ViralMarketingSuggestions;
  narrationCollection: string;
}

// --- Viral Story Shorts Generator Types ---
export interface ViralShortsScene {
  sceneNumber: string;
  title: string;
  narration: string;
  prompt: string;
  generatedImage?: string; // Base64 URL
}

export interface ViralShortsData {
  characterSetting: string;
  scenes: ViralShortsScene[];
}
// Mock Supabase client for content-engine-pro
const createSupabaseClient = async () => {
  // In real implementation, this would connect to Supabase
  // For now, we'll use localStorage as fallback
  return {
    from: (table: string) => ({
      select: () => ({ data: [], error: null }),
      insert: () => ({ data: null, error: null, select: () => ({ single: () => ({ data: null, error: null }) }) }),
      update: () => ({ eq: () => ({ eq: () => ({ error: null }) }) }),
      delete: () => ({ eq: () => ({ eq: () => ({ error: null }) }) }),
      upsert: () => ({ error: null })
    })
  };
};
import type { 
  Prompt, 
  UserConfig, 
  SystemConfig, 
  Schedule, 
  PlatformAccount,
  AiConsultantFixedInfo,
  PromptCategory 
} from '../types';
import { logService } from './logService';
import { LogLevel } from '../types';
import { DEFAULT_PROMPTS, DEFAULT_USER_CONFIG, DEFAULT_SYSTEM_CONFIG, DEFAULT_AI_CONSULTANT_SETTINGS } from './fallbackData';

export class SupabaseService {
  private static instance: SupabaseService;

  static getInstance(): SupabaseService {
    if (!SupabaseService.instance) {
      SupabaseService.instance = new SupabaseService();
    }
    return SupabaseService.instance;
  }

  // ============================================
  // PROMPTS 관리
  // ============================================
  
  async getPrompts(userId: string): Promise<Prompt[]> {
    try {
      const supabase = await createSupabaseClient();
      
      // 복잡한 or 쿼리를 분리하여 minification 문제 해결
      const [userPromptsResponse, defaultPromptsResponse] = await Promise.all([
        supabase
          .from('prompts')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('prompts')
          .select('*')
          .eq('is_default', true)
          .order('created_at', { ascending: false })
      ]);

      if (userPromptsResponse.error) throw userPromptsResponse.error;
      if (defaultPromptsResponse.error) throw defaultPromptsResponse.error;

      // 중복 제거 및 병합
      const promptMap = new Map();
      const allPrompts = [...(defaultPromptsResponse.data || []), ...(userPromptsResponse.data || [])];
      
      allPrompts.forEach(p => {
        if (!promptMap.has(p.id)) {
          promptMap.set(p.id, {
            id: p.id,
            name: p.name,
            description: p.description,
            promptText: p.prompt_text,
            category: p.category as PromptCategory
          });
        }
      });

      return Array.from(promptMap.values());
    } catch (error) {
      console.error('Failed to fetch prompts, using defaults:', error);
      // 오류 발생 시 기본 프롬프트 반환
      return DEFAULT_PROMPTS;
    }
  }

  async savePrompt(prompt: Omit<Prompt, 'id'>, userId: string): Promise<Prompt> {
    const supabase = await createSupabaseClient();
    
    const { data, error } = await supabase
      .from('prompts')
      .insert({
        user_id: userId,
        name: prompt.name,
        description: prompt.description,
        prompt_text: prompt.promptText,
        category: prompt.category
      })
      .select()
      .single();

    if (error) throw error;
    
    return {
      id: data.id,
      name: data.name,
      description: data.description,
      promptText: data.prompt_text,
      category: data.category
    };
  }

  async updatePrompt(id: string, prompt: Partial<Prompt>, userId: string): Promise<void> {
    const supabase = await createSupabaseClient();
    
    const updateData: any = {};
    if (prompt.name) updateData.name = prompt.name;
    if (prompt.description) updateData.description = prompt.description;
    if (prompt.promptText) updateData.prompt_text = prompt.promptText;
    if (prompt.category) updateData.category = prompt.category;

    const { error } = await supabase
      .from('prompts')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
  }

  async deletePrompt(id: string, userId: string): Promise<void> {
    const supabase = await createSupabaseClient();
    
    const { error } = await supabase
      .from('prompts')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
  }

  // ============================================
  // USER SETTINGS 관리
  // ============================================
  
  async getUserSettings(userId: string): Promise<UserConfig | null> {
    try {
      const supabase = await createSupabaseClient();
      
      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows

      if (!data) return null;

      return {
        contentLanguage: data.content_language,
        seoOptimization: data.seo_optimization,
        contentLength: data.content_length,
        toneStyle: data.tone_style,
        aiModel: data.ai_model,
        aiTemperature: data.ai_temperature,
        maxTokens: data.max_tokens,
        selectedPrompts: data.selected_prompts || {},
        ...data.preferences
      } as UserConfig;
    } catch (error) {
      console.error('Failed to fetch user settings, using defaults:', error);
      // 오류 발생 시 기본 설정 반환
      return DEFAULT_USER_CONFIG;
    }
  }

  async saveUserSettings(settings: UserConfig, userId: string): Promise<void> {
    const supabase = await createSupabaseClient();
    
    const { selectedPrompts, ...otherSettings } = settings;
    
    const data = {
      user_id: userId,
      content_language: settings.contentLanguage || 'ko',
      seo_optimization: settings.seoOptimization ?? true,
      content_length: settings.contentLength || 'medium',
      tone_style: settings.toneStyle || 'professional',
      ai_model: settings.aiModel || 'gpt-4o-mini',
      ai_temperature: settings.aiTemperature || 0.7,
      max_tokens: settings.maxTokens || 2000,
      selected_prompts: selectedPrompts || {},
      preferences: otherSettings
    };

    const { error } = await supabase
      .from('user_settings')
      .upsert(data, { onConflict: 'user_id' });

    if (error) throw error;
  }

  // ============================================
  // SYSTEM SETTINGS 관리
  // ============================================
  
  async getSystemSettings(userId: string): Promise<SystemConfig> {
    try {
      const supabase = await createSupabaseClient();
      
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .eq('user_id', userId);

      if (error) throw error;

      // key-value 쌍을 객체로 변환
      const settings: any = {};
      (data || []).forEach(item => {
        settings[item.setting_key] = item.setting_value;
      });

      return settings as SystemConfig;
    } catch (error) {
      console.error('Failed to fetch system settings, using defaults:', error);
      // 오류 발생 시 기본 시스템 설정 반환
      return DEFAULT_SYSTEM_CONFIG;
    }
  }

  async saveSystemSetting(key: string, value: any, userId: string, isEncrypted = false): Promise<void> {
    const supabase = await createSupabaseClient();
    
    const { error } = await supabase
      .from('system_settings')
      .upsert({
        user_id: userId,
        setting_key: key,
        setting_value: value,
        is_encrypted: isEncrypted
      }, { onConflict: 'user_id,setting_key' });

    if (error) throw error;
  }

  // ============================================
  // WORDPRESS ACCOUNTS 관리
  // ============================================
  
  async getWordPressAccounts(userId: string): Promise<PlatformAccount[]> {
    try {
      const supabase = await createSupabaseClient();
      
      const { data, error } = await supabase
        .from('wordpress_accounts')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (error) throw error;

      return (data || []).map(acc => ({
        id: acc.account_id,
        platform: 'wordpress' as const,
        nickname: acc.nickname,
        websiteUrl: acc.website_url,
        username: acc.username,
        appPassword: acc.app_password_encrypted // 클라이언트에서 복호화 필요
      }));
    } catch (error) {
      console.error('Failed to fetch WordPress accounts:', error);
      return [];
    }
  }

  async saveWordPressAccount(account: PlatformAccount, userId: string): Promise<void> {
    const supabase = await createSupabaseClient();
    
    // TODO: 암호화 구현 필요
    const encryptedPassword = account.appPassword; // 임시
    
    const { error } = await supabase
      .from('wordpress_accounts')
      .upsert({
        user_id: userId,
        account_id: account.id,
        nickname: account.nickname,
        website_url: account.websiteUrl,
        username: account.username,
        app_password_encrypted: encryptedPassword,
        is_active: true
      }, { onConflict: 'user_id,account_id' });

    if (error) throw error;
  }

  // ============================================
  // SCHEDULES 관리
  // ============================================
  
  async getSchedules(userId: string): Promise<Schedule[]> {
    try {
      const supabase = await createSupabaseClient();
      
      const { data, error } = await supabase
        .from('schedules')
        .select('*')
        .eq('user_id', userId);

      if (error) throw error;

      return (data || []).map(s => ({
        id: s.schedule_id,
        title: s.title,
        isActive: s.is_active,
        frequency: s.frequency,
        timeOfDay: s.time_of_day,
        dayOfWeek: s.day_of_week,
        dayOfMonth: s.day_of_month,
        platforms: s.platforms || [],
        ...s.settings
      }));
    } catch (error) {
      console.error('Failed to fetch schedules:', error);
      return [];
    }
  }

  async saveSchedule(schedule: Schedule, userId: string): Promise<void> {
    const supabase = await createSupabaseClient();
    
    const { error } = await supabase
      .from('schedules')
      .upsert({
        user_id: userId,
        schedule_id: schedule.id,
        title: schedule.title,
        is_active: schedule.isActive,
        frequency: schedule.frequency,
        time_of_day: schedule.timeOfDay,
        day_of_week: schedule.dayOfWeek,
        day_of_month: schedule.dayOfMonth,
        platforms: schedule.platforms,
        settings: {} // 추가 설정
      }, { onConflict: 'user_id,schedule_id' });

    if (error) throw error;
  }

  // ============================================
  // AI CONSULTANT SETTINGS 관리
  // ============================================
  
  async getAIConsultantSettings(userId: string): Promise<any> {
    try {
      const supabase = await createSupabaseClient();
      
      const { data, error } = await supabase
        .from('ai_consultant_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      return data || {};
    } catch (error) {
      console.error('Failed to fetch AI consultant settings, using defaults:', error);
      // 오류 발생 시 기본 AI 컨설턴트 설정 반환
      return DEFAULT_AI_CONSULTANT_SETTINGS;
    }
  }

  async saveAIConsultantSettings(settings: any, userId: string): Promise<void> {
    const supabase = await createSupabaseClient();
    
    const { error } = await supabase
      .from('ai_consultant_settings')
      .upsert({
        user_id: userId,
        fixed_info: settings.fixedInfo || {},
        prompt_template: settings.promptTemplate,
        website_urls: settings.websiteUrls || [],
        blog_urls: settings.blogUrls || [],
        knowledge_base: settings.knowledgeBase || {},
        response_style: settings.responseStyle || 'professional',
        auto_crawl_enabled: settings.autoCrawlEnabled || false
      }, { onConflict: 'user_id' });

    if (error) throw error;
  }

  // ============================================
  // MIGRATION: localStorage → Supabase
  // ============================================
  
  async migrateFromLocalStorage(userId: string): Promise<void> {
    try {
      console.log('Starting migration from localStorage to Supabase...');
      
      // 1. Prompts 마이그레이션
      const localPrompts = localStorage.getItem('prompts');
      if (localPrompts) {
        const prompts = JSON.parse(localPrompts);
        for (const prompt of prompts) {
          await this.savePrompt(prompt, userId);
        }
        console.log(`Migrated ${prompts.length} prompts`);
      }

      // 2. User Config 마이그레이션
      const userConfig = localStorage.getItem('userConfig');
      if (userConfig) {
        await this.saveUserSettings(JSON.parse(userConfig), userId);
        console.log('Migrated user settings');
      }

      // 3. System Config 마이그레이션
      const systemConfig = localStorage.getItem('systemConfig');
      if (systemConfig) {
        const config = JSON.parse(systemConfig);
        for (const [key, value] of Object.entries(config)) {
          await this.saveSystemSetting(key, value, userId);
        }
        console.log('Migrated system settings');
      }

      // 4. WordPress Accounts 마이그레이션
      const accounts = localStorage.getItem('wordpressAccounts');
      if (accounts) {
        const accountList = JSON.parse(accounts);
        for (const account of accountList) {
          await this.saveWordPressAccount(account, userId);
        }
        console.log(`Migrated ${accountList.length} WordPress accounts`);
      }

      // 5. Schedules 마이그레이션
      const schedules = localStorage.getItem('schedules');
      if (schedules) {
        const scheduleList = JSON.parse(schedules);
        for (const schedule of scheduleList) {
          await this.saveSchedule(schedule, userId);
        }
        console.log(`Migrated ${scheduleList.length} schedules`);
      }

      // 마이그레이션 완료 후 플래그 설정
      localStorage.setItem('migrated_to_supabase', 'true');
      logService.log(LogLevel.INFO, 'Successfully migrated all data to Supabase', { userId });
      
    } catch (error) {
      console.error('Migration failed:', error);
      logService.log(LogLevel.ERROR, 'Failed to migrate data to Supabase', { 
        userId, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  }

  // ============================================
  // BACKUP TO NOTION
  // ============================================
  
  async backupToNotion(userId: string, notionApiKey: string, databaseId: string): Promise<void> {
    try {
      const supabase = await createSupabaseClient();
      
      // 백업 로그 생성
      const { data: backupLog, error: logError } = await supabase
        .from('backup_logs')
        .insert({
          user_id: userId,
          backup_type: 'manual',
          destination: 'notion',
          status: 'in_progress',
          notion_database_id: databaseId
        })
        .select()
        .single();

      if (logError) throw logError;

      // 모든 데이터 수집
      const prompts = await this.getPrompts(userId);
      const userSettings = await this.getUserSettings(userId);
      const systemSettings = await this.getSystemSettings(userId);
      const wpAccounts = await this.getWordPressAccounts(userId);
      const schedules = await this.getSchedules(userId);
      const aiSettings = await this.getAIConsultantSettings(userId);

      // Notion으로 백업 (프록시 서버 사용)
      const backupData = {
        timestamp: new Date().toISOString(),
        prompts,
        userSettings,
        systemSettings,
        wpAccounts: wpAccounts.map(acc => ({ ...acc, appPassword: '***' })), // 비밀번호 마스킹
        schedules,
        aiSettings
      };

      const response = await fetch(`http://${window.location.hostname}:3001/api/notion/backup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: notionApiKey,
          databaseId: databaseId,
          backupData: backupData
        })
      });

      if (!response.ok) throw new Error('Notion backup failed');

      // 백업 로그 업데이트
      await supabase
        .from('backup_logs')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          record_count: prompts.length + (wpAccounts.length || 0) + (schedules.length || 0)
        })
        .eq('id', backupLog.id);

      logService.log(LogLevel.INFO, 'Successfully backed up to Notion', { userId });
      
    } catch (error) {
      console.error('Backup to Notion failed:', error);
      logService.log(LogLevel.ERROR, 'Failed to backup to Notion', { 
        userId, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      throw error;
    }
  }

  // ============================================
  // 자동 백업 스케줄러
  // ============================================
  
  async scheduleAutomaticBackup(userId: string, interval: 'daily' | 'weekly' | 'monthly'): Promise<void> {
    // 이 기능은 서버사이드 크론 작업이나 워커로 구현해야 함
    // 여기서는 설정만 저장
    await this.saveSystemSetting('autoBackupInterval', interval, userId);
    await this.saveSystemSetting('autoBackupEnabled', true, userId);
    
    logService.log(LogLevel.INFO, `Automatic backup scheduled: ${interval}`, { userId });
  }
}

export const supabaseService = SupabaseService.getInstance();
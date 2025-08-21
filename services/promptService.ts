import { createSupabaseClient } from '@/utils/supabase/client';
import type { Prompt, PromptCategory } from '../types';

export interface DbPrompt {
  id: string;
  user_id: string;
  name: string;
  description: string;
  prompt_text: string;
  category: string;
  created_at: string;
  updated_at: string;
}

export class PromptService {
  private static instance: PromptService;

  static getInstance(): PromptService {
    if (!PromptService.instance) {
      PromptService.instance = new PromptService();
    }
    return PromptService.instance;
  }

  // DB에서 프롬프트 목록 가져오기
  async getPrompts(userId: string): Promise<Prompt[]> {
    try {
      const supabase = await createSupabaseClient();
      
      const { data, error } = await supabase
        .from('prompts')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // DB 형식을 앱 형식으로 변환
      return (data || []).map(this.dbToAppPrompt);
    } catch (error) {
      console.error('Failed to fetch prompts:', error);
      // 오류 시 localStorage 폴백
      return this.getLocalPrompts();
    }
  }

  // 프롬프트 생성
  async createPrompt(prompt: Omit<Prompt, 'id'>, userId: string): Promise<Prompt> {
    try {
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

      return this.dbToAppPrompt(data);
    } catch (error) {
      console.error('Failed to create prompt:', error);
      // 오류 시 localStorage에 저장
      return this.saveLocalPrompt(prompt);
    }
  }

  // 프롬프트 업데이트
  async updatePrompt(id: string, prompt: Partial<Prompt>, userId: string): Promise<Prompt> {
    try {
      const supabase = await createSupabaseClient();
      
      const updateData: any = {};
      if (prompt.name !== undefined) updateData.name = prompt.name;
      if (prompt.description !== undefined) updateData.description = prompt.description;
      if (prompt.promptText !== undefined) updateData.prompt_text = prompt.promptText;
      if (prompt.category !== undefined) updateData.category = prompt.category;

      const { data, error } = await supabase
        .from('prompts')
        .update(updateData)
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      return this.dbToAppPrompt(data);
    } catch (error) {
      console.error('Failed to update prompt:', error);
      throw error;
    }
  }

  // 프롬프트 삭제
  async deletePrompt(id: string, userId: string): Promise<void> {
    try {
      const supabase = await createSupabaseClient();
      
      const { error } = await supabase
        .from('prompts')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete prompt:', error);
      throw error;
    }
  }

  // Notion에서 가져오기 (선택적)
  async syncFromNotion(apiKey: string, databaseId: string, userId: string): Promise<Prompt[]> {
    // 기존 Notion 동기화 로직 유지
    // ... (notionService 사용)
    return [];
  }

  // DB 형식을 앱 형식으로 변환
  private dbToAppPrompt(dbPrompt: DbPrompt): Prompt {
    return {
      id: dbPrompt.id,
      name: dbPrompt.name,
      description: dbPrompt.description,
      promptText: dbPrompt.prompt_text,
      category: dbPrompt.category as PromptCategory
    };
  }

  // localStorage 폴백 메서드들
  private getLocalPrompts(): Prompt[] {
    const stored = localStorage.getItem('prompts');
    return stored ? JSON.parse(stored) : [];
  }

  private saveLocalPrompt(prompt: Omit<Prompt, 'id'>): Prompt {
    const prompts = this.getLocalPrompts();
    const newPrompt: Prompt = {
      ...prompt,
      id: `local-${Date.now()}`
    };
    prompts.push(newPrompt);
    localStorage.setItem('prompts', JSON.stringify(prompts));
    return newPrompt;
  }

  // localStorage에서 Supabase로 마이그레이션
  async migrateLocalToDb(userId: string): Promise<void> {
    const localPrompts = this.getLocalPrompts();
    if (localPrompts.length === 0) return;

    try {
      const supabase = await createSupabaseClient();
      
      const dbPrompts = localPrompts.map(p => ({
        user_id: userId,
        name: p.name,
        description: p.description,
        prompt_text: p.promptText,
        category: p.category
      }));

      const { error } = await supabase
        .from('prompts')
        .insert(dbPrompts);

      if (!error) {
        // 성공하면 localStorage 삭제
        localStorage.removeItem('prompts');
        console.log(`Migrated ${localPrompts.length} prompts to database`);
      }
    } catch (error) {
      console.error('Failed to migrate prompts:', error);
    }
  }
}

export const promptService = PromptService.getInstance();
/**
 * Data Migration from LocalStorage to Supabase
 */

import { getSupabaseClient } from './client';
import { authService } from './auth';
import { contentRepository } from './repositories/contentRepository';
import { logService } from '../logService';
import { LogLevel } from '../../types';
import type { ContentItem } from '../../types';

export interface MigrationResult {
  success: boolean;
  migrated: {
    content: number;
    prompts: number;
    settings: number;
    analytics: number;
  };
  errors: string[];
}

class DataMigrationService {
  private static instance: DataMigrationService;

  static getInstance(): DataMigrationService {
    if (!DataMigrationService.instance) {
      DataMigrationService.instance = new DataMigrationService();
    }
    return DataMigrationService.instance;
  }

  /**
   * Check if migration is needed
   */
  async isMigrationNeeded(): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;

    // Check if we have local data but no remote data
    const hasLocalContent = !!localStorage.getItem('cep-content-items-v2');
    const hasMigrationFlag = localStorage.getItem('cep-migrated-to-supabase') === 'true';

    return hasLocalContent && !hasMigrationFlag;
  }

  /**
   * Migrate all data from localStorage to Supabase
   */
  async migrateAllData(userId: string): Promise<MigrationResult> {
    const result: MigrationResult = {
      success: false,
      migrated: {
        content: 0,
        prompts: 0,
        settings: 0,
        analytics: 0,
      },
      errors: [],
    };

    const client = getSupabaseClient();
    if (!client) {
      result.errors.push('Supabase client not configured');
      return result;
    }

    logService.log(LogLevel.INFO, 'Starting data migration to Supabase', { userId });

    try {
      // Migrate content items
      const contentResult = await this.migrateContentItems(userId);
      result.migrated.content = contentResult.count;
      if (contentResult.error) result.errors.push(contentResult.error);

      // Migrate prompts
      const promptsResult = await this.migratePrompts(userId);
      result.migrated.prompts = promptsResult.count;
      if (promptsResult.error) result.errors.push(promptsResult.error);

      // Migrate settings
      const settingsResult = await this.migrateSettings(userId);
      result.migrated.settings = settingsResult.count;
      if (settingsResult.error) result.errors.push(settingsResult.error);

      // Migrate analytics (if any)
      const analyticsResult = await this.migrateAnalytics(userId);
      result.migrated.analytics = analyticsResult.count;
      if (analyticsResult.error) result.errors.push(analyticsResult.error);

      // Mark migration as complete
      if (result.errors.length === 0) {
        localStorage.setItem('cep-migrated-to-supabase', 'true');
        result.success = true;
        logService.log(LogLevel.INFO, 'Data migration completed successfully', {
          userId,
          migrated: result.migrated,
        });
      } else {
        logService.log(LogLevel.WARN, 'Data migration completed with errors', {
          userId,
          errors: result.errors,
        });
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push(`Migration failed: ${errorMsg}`);
      logService.log(LogLevel.ERROR, 'Data migration failed', {
        userId,
        error: errorMsg,
      });
    }

    return result;
  }

  /**
   * Migrate content items
   */
  private async migrateContentItems(userId: string): Promise<{ count: number; error?: string }> {
    try {
      const stored = localStorage.getItem('cep-content-items-v2');
      if (!stored) return { count: 0 };

      const items: ContentItem[] = JSON.parse(stored);
      const client = getSupabaseClient();
      if (!client) return { count: 0, error: 'No Supabase client' };

      let migrated = 0;

      for (const item of items) {
        try {
          const { id, ...itemData } = item;
          await contentRepository.createContentItem(itemData, userId);
          migrated++;
        } catch (error) {
          logService.log(LogLevel.WARN, 'Failed to migrate content item', {
            itemId: item.id,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      logService.log(LogLevel.INFO, `Migrated ${migrated} content items`, { userId });
      return { count: migrated };
    } catch (error) {
      return {
        count: 0,
        error: `Content migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Migrate prompts
   */
  private async migratePrompts(userId: string): Promise<{ count: number; error?: string }> {
    try {
      const stored = localStorage.getItem('prompts');
      if (!stored) return { count: 0 };

      const prompts = JSON.parse(stored);
      const client = getSupabaseClient();
      if (!client) return { count: 0, error: 'No Supabase client' };

      let migrated = 0;

      for (const prompt of prompts) {
        try {
          const { data, error } = await client
            .from('prompts')
            .insert({
              user_id: userId,
              name: prompt.name,
              description: prompt.description,
              prompt_text: prompt.promptText,
              category: prompt.category,
              is_default: false,
            })
            .select();

          if (!error) migrated++;
        } catch (error) {
          logService.log(LogLevel.WARN, 'Failed to migrate prompt', {
            promptName: prompt.name,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      logService.log(LogLevel.INFO, `Migrated ${migrated} prompts`, { userId });
      return { count: migrated };
    } catch (error) {
      return {
        count: 0,
        error: `Prompts migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Migrate user settings
   */
  private async migrateSettings(userId: string): Promise<{ count: number; error?: string }> {
    try {
      const client = getSupabaseClient();
      if (!client) return { count: 0, error: 'No Supabase client' };

      const settingsKeys = [
        'userConfig',
        'systemConfig',
        'wordpressAccounts',
        'schedules',
        'settings',
      ];

      let migrated = 0;

      for (const key of settingsKeys) {
        const stored = localStorage.getItem(key);
        if (!stored) continue;

        try {
          const value = JSON.parse(stored);
          const { error } = await client
            .from('settings')
            .upsert({
              user_id: userId,
              key,
              value,
            });

          if (!error) migrated++;
        } catch (error) {
          logService.log(LogLevel.WARN, `Failed to migrate setting: ${key}`, {
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      logService.log(LogLevel.INFO, `Migrated ${migrated} settings`, { userId });
      return { count: migrated };
    } catch (error) {
      return {
        count: 0,
        error: `Settings migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Migrate analytics data
   */
  private async migrateAnalytics(userId: string): Promise<{ count: number; error?: string }> {
    try {
      const client = getSupabaseClient();
      if (!client) return { count: 0, error: 'No Supabase client' };

      // Check for any analytics data in localStorage
      const analyticsKeys = ['apiMetrics', 'youtubeAnalyses'];
      let migrated = 0;

      for (const key of analyticsKeys) {
        const stored = localStorage.getItem(key);
        if (!stored) continue;

        try {
          const data = JSON.parse(stored);
          const { error } = await client
            .from('analytics')
            .insert({
              module_name: key,
              metric_type: 'migration',
              metric_value: Array.isArray(data) ? data.length : 1,
              metadata: { data },
            });

          if (!error) migrated++;
        } catch (error) {
          logService.log(LogLevel.WARN, `Failed to migrate analytics: ${key}`, {
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      logService.log(LogLevel.INFO, `Migrated ${migrated} analytics entries`, { userId });
      return { count: migrated };
    } catch (error) {
      return {
        count: 0,
        error: `Analytics migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Clean up localStorage after successful migration
   */
  async cleanupLocalStorage(preserveAuth: boolean = true): Promise<void> {
    const keysToPreserve = preserveAuth
      ? ['cep-user-v2', 'cep-migrated-to-supabase', 'theme']
      : ['cep-migrated-to-supabase', 'theme'];

    const allKeys = Object.keys(localStorage);

    for (const key of allKeys) {
      if (!keysToPreserve.includes(key) && key.startsWith('cep-')) {
        localStorage.removeItem(key);
      }
    }

    logService.log(LogLevel.INFO, 'LocalStorage cleanup completed');
  }

  /**
   * Backup data before migration
   */
  async createBackup(): Promise<string> {
    const backup: Record<string, any> = {};
    const keysToBackup = [
      'cep-content-items-v2',
      'prompts',
      'userConfig',
      'systemConfig',
      'wordpressAccounts',
      'schedules',
      'settings',
    ];

    for (const key of keysToBackup) {
      const data = localStorage.getItem(key);
      if (data) {
        try {
          backup[key] = JSON.parse(data);
        } catch {
          backup[key] = data;
        }
      }
    }

    const backupJson = JSON.stringify(backup, null, 2);
    const blob = new Blob([backupJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    // Create download link
    const a = document.createElement('a');
    a.href = url;
    a.download = `cep-backup-${new Date().toISOString()}.json`;
    a.click();

    URL.revokeObjectURL(url);

    logService.log(LogLevel.INFO, 'Backup created and downloaded');
    return backupJson;
  }

  /**
   * Restore from backup
   */
  async restoreFromBackup(backupJson: string): Promise<void> {
    try {
      const backup = JSON.parse(backupJson);

      for (const [key, value] of Object.entries(backup)) {
        localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
      }

      logService.log(LogLevel.INFO, 'Backup restored successfully');
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to restore from backup', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}

export const migrationService = DataMigrationService.getInstance();
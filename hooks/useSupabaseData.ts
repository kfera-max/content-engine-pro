import { useState, useEffect } from 'react';
import { getSupabaseClient } from '../services/supabase/client';
import { authService } from '../services/supabase/auth';
import { contentRepository } from '../services/supabase/repositories/contentRepository';
import { logService } from '../services/logService';
import { LogLevel } from '../types';
import type { ContentItem } from '../types';

/**
 * Hook for managing data with Supabase or localStorage fallback
 */
export function useSupabaseData<T>(
  key: string,
  initialValue: T,
  tableName?: string
): [T, React.Dispatch<React.SetStateAction<T>>, boolean, Error | null] {
  const [data, setData] = useState<T>(initialValue);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isSupabaseEnabled, setIsSupabaseEnabled] = useState(false);

  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const client = getSupabaseClient();
        const currentUser = authService.getCurrentUser();

        if (client && currentUser && tableName) {
          // Try to load from Supabase
          setIsSupabaseEnabled(true);

          if (tableName === 'content_items') {
            const items = await contentRepository.getContentItems(currentUser.id);
            setData(items as unknown as T);
          } else {
            // Generic table query
            const { data: result, error } = await client
              .from(tableName)
              .select('*')
              .eq('user_id', currentUser.id);

            if (error) throw error;
            setData(result as T);
          }

          logService.log(LogLevel.INFO, `Loaded data from Supabase: ${tableName}`, {
            userId: currentUser.id,
            count: Array.isArray(data) ? data.length : 1
          });
        } else {
          // Fallback to localStorage
          const stored = localStorage.getItem(key);
          if (stored) {
            setData(JSON.parse(stored));
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
        logService.log(LogLevel.ERROR, 'Failed to load data', {
          key,
          tableName,
          error: err instanceof Error ? err.message : 'Unknown error'
        });

        // Fallback to localStorage on error
        const stored = localStorage.getItem(key);
        if (stored) {
          setData(JSON.parse(stored));
        }
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [key, tableName]);

  // Save data when it changes
  useEffect(() => {
    const saveData = async () => {
      try {
        const client = getSupabaseClient();
        const currentUser = authService.getCurrentUser();

        if (client && currentUser && tableName && isSupabaseEnabled) {
          // Save to Supabase
          if (tableName === 'content_items' && Array.isArray(data)) {
            // Handle content items specially
            for (const item of data as unknown as ContentItem[]) {
              if (item.id) {
                await contentRepository.updateContentItem(
                  item.id,
                  item,
                  currentUser.id
                );
              } else {
                await contentRepository.createContentItem(
                  item,
                  currentUser.id
                );
              }
            }
          } else {
            // Generic upsert
            const { error } = await client
              .from(tableName)
              .upsert({
                user_id: currentUser.id,
                key,
                value: data
              });

            if (error) throw error;
          }
        } else {
          // Fallback to localStorage
          localStorage.setItem(key, JSON.stringify(data));
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
        logService.log(LogLevel.ERROR, 'Failed to save data', {
          key,
          tableName,
          error: err instanceof Error ? err.message : 'Unknown error'
        });

        // Still save to localStorage as backup
        localStorage.setItem(key, JSON.stringify(data));
      }
    };

    // Don't save on initial load
    if (!loading) {
      saveData();
    }
  }, [data, key, tableName, isSupabaseEnabled, loading]);

  return [data, setData, loading, error];
}

/**
 * Hook specifically for content items
 */
export function useContentItems() {
  return useSupabaseData<ContentItem[]>(
    'cep-content-items-v2',
    [],
    'content_items'
  );
}

/**
 * Hook for user settings
 */
export function useUserSettings<T>(settingKey: string, defaultValue: T) {
  return useSupabaseData<T>(
    `cep-settings-${settingKey}`,
    defaultValue,
    'settings'
  );
}

/**
 * Hook for analytics data
 */
export function useAnalytics(moduleName: string) {
  return useSupabaseData(
    `cep-analytics-${moduleName}`,
    [],
    'analytics'
  );
}
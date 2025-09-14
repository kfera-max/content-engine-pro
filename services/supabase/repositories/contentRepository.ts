/**
 * Content Repository - Real database operations for content items
 */

import { getSupabaseClient } from '../client';
import type { Database } from '../client';
import type { ContentItem, ContentStatus } from '../../../types';
import { logService } from '../../logService';
import { LogLevel } from '../../../types';

type ContentRow = Database['public']['Tables']['content_items']['Row'];
type ContentInsert = Database['public']['Tables']['content_items']['Insert'];
type ContentUpdate = Database['public']['Tables']['content_items']['Update'];

export class ContentRepository {
  private static instance: ContentRepository;

  static getInstance(): ContentRepository {
    if (!ContentRepository.instance) {
      ContentRepository.instance = new ContentRepository();
    }
    return ContentRepository.instance;
  }

  /**
   * Convert database row to ContentItem
   */
  private rowToContentItem(row: ContentRow): ContentItem {
    return {
      id: row.id,
      topic: row.topic,
      status: row.status as ContentStatus,
      createdDate: row.created_at,
      publishedDate: row.published_at,
      ...row.content_data,
    } as ContentItem;
  }

  /**
   * Convert ContentItem to database format
   */
  private contentItemToRow(item: Partial<ContentItem>, userId: string): ContentInsert {
    const { id, topic, status, createdDate, publishedDate, ...contentData } = item as any;

    return {
      user_id: userId,
      topic: topic || '',
      status: status || 'Draft',
      content_data: contentData,
      published_at: publishedDate,
    };
  }

  /**
   * Get all content items for a user
   */
  async getContentItems(userId: string): Promise<ContentItem[]> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to localStorage
      const stored = localStorage.getItem('cep-content-items-v2');
      return stored ? JSON.parse(stored) : [];
    }

    try {
      const { data, error } = await client
        .from('content_items')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      logService.log(LogLevel.INFO, `Fetched ${data?.length || 0} content items`, { userId });
      return data?.map(row => this.rowToContentItem(row)) || [];
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to fetch content items', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
      });

      // Fallback to localStorage
      const stored = localStorage.getItem('cep-content-items-v2');
      return stored ? JSON.parse(stored) : [];
    }
  }

  /**
   * Create a new content item
   */
  async createContentItem(item: Omit<ContentItem, 'id'>, userId: string): Promise<ContentItem> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to localStorage
      const newItem = { ...item, id: crypto.randomUUID() } as ContentItem;
      const stored = localStorage.getItem('cep-content-items-v2');
      const items = stored ? JSON.parse(stored) : [];
      items.push(newItem);
      localStorage.setItem('cep-content-items-v2', JSON.stringify(items));
      return newItem;
    }

    try {
      const insertData = this.contentItemToRow(item, userId);

      const { data, error } = await client
        .from('content_items')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;

      logService.log(LogLevel.INFO, `Created content item: ${item.topic}`, { userId });
      return this.rowToContentItem(data);
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to create content item', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
      });
      throw error;
    }
  }

  /**
   * Update a content item
   */
  async updateContentItem(id: string, updates: Partial<ContentItem>, userId: string): Promise<ContentItem> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to localStorage
      const stored = localStorage.getItem('cep-content-items-v2');
      const items = stored ? JSON.parse(stored) : [];
      const index = items.findIndex((item: ContentItem) => item.id === id);
      if (index !== -1) {
        items[index] = { ...items[index], ...updates };
        localStorage.setItem('cep-content-items-v2', JSON.stringify(items));
        return items[index];
      }
      throw new Error('Content item not found');
    }

    try {
      const { status, topic, publishedDate, ...contentData } = updates;

      const updateData: ContentUpdate = {};
      if (status !== undefined) updateData.status = status as any;
      if (topic !== undefined) updateData.topic = topic;
      if (publishedDate !== undefined) updateData.published_at = publishedDate;
      if (Object.keys(contentData).length > 0) {
        updateData.content_data = contentData as any;
      }

      const { data, error } = await client
        .from('content_items')
        .update(updateData)
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      logService.log(LogLevel.INFO, `Updated content item: ${id}`, { userId });
      return this.rowToContentItem(data);
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to update content item', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
        itemId: id,
      });
      throw error;
    }
  }

  /**
   * Delete a content item
   */
  async deleteContentItem(id: string, userId: string): Promise<void> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to localStorage
      const stored = localStorage.getItem('cep-content-items-v2');
      const items = stored ? JSON.parse(stored) : [];
      const filtered = items.filter((item: ContentItem) => item.id !== id);
      localStorage.setItem('cep-content-items-v2', JSON.stringify(filtered));
      return;
    }

    try {
      const { error } = await client
        .from('content_items')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (error) throw error;

      logService.log(LogLevel.INFO, `Deleted content item: ${id}`, { userId });
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to delete content item', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
        itemId: id,
      });
      throw error;
    }
  }

  /**
   * Batch update content items
   */
  async batchUpdateStatus(ids: string[], status: ContentStatus, userId: string): Promise<void> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to localStorage
      const stored = localStorage.getItem('cep-content-items-v2');
      const items = stored ? JSON.parse(stored) : [];
      items.forEach((item: ContentItem) => {
        if (ids.includes(item.id)) {
          item.status = status;
        }
      });
      localStorage.setItem('cep-content-items-v2', JSON.stringify(items));
      return;
    }

    try {
      const { error } = await client
        .from('content_items')
        .update({ status })
        .in('id', ids)
        .eq('user_id', userId);

      if (error) throw error;

      logService.log(LogLevel.INFO, `Batch updated ${ids.length} items to status: ${status}`, { userId });
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to batch update content items', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
        itemIds: ids,
      });
      throw error;
    }
  }

  /**
   * Get content statistics
   */
  async getContentStats(userId: string): Promise<{
    total: number;
    published: number;
    scheduled: number;
    draft: number;
  }> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to localStorage
      const stored = localStorage.getItem('cep-content-items-v2');
      const items: ContentItem[] = stored ? JSON.parse(stored) : [];
      return {
        total: items.length,
        published: items.filter(i => i.status === 'Published').length,
        scheduled: items.filter(i => i.status === 'Scheduled').length,
        draft: items.filter(i => i.status === 'Draft').length,
      };
    }

    try {
      const { data, error } = await client
        .from('content_items')
        .select('status')
        .eq('user_id', userId);

      if (error) throw error;

      const stats = {
        total: data?.length || 0,
        published: data?.filter(i => i.status === 'Published').length || 0,
        scheduled: data?.filter(i => i.status === 'Scheduled').length || 0,
        draft: data?.filter(i => i.status === 'Draft').length || 0,
      };

      logService.log(LogLevel.INFO, 'Retrieved content statistics', { userId, stats });
      return stats;
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to get content statistics', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
      });

      // Fallback to empty stats
      return {
        total: 0,
        published: 0,
        scheduled: 0,
        draft: 0,
      };
    }
  }
}

export const contentRepository = ContentRepository.getInstance();
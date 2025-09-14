/**
 * Production-ready Supabase Client
 * Real database connection with proper error handling
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { logService } from '../logService';
import { LogLevel } from '../../types';

// Database types
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          username: string;
          tier: 'Free' | 'Starter' | 'Pro' | 'Mastermind';
          created_at: string;
          updated_at: string;
          metadata: Record<string, any>;
        };
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      content_items: {
        Row: {
          id: string;
          user_id: string;
          topic: string;
          status: 'Draft' | 'Scheduled' | 'Published' | 'Archived';
          content_data: Record<string, any>;
          created_at: string;
          updated_at: string;
          published_at?: string;
        };
        Insert: Omit<Database['public']['Tables']['content_items']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['content_items']['Insert']>;
      };
      analytics: {
        Row: {
          id: string;
          module_name: string;
          metric_type: string;
          metric_value: number;
          metadata: Record<string, any>;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['analytics']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['analytics']['Insert']>;
      };
      prompts: {
        Row: {
          id: string;
          user_id?: string;
          name: string;
          description: string;
          prompt_text: string;
          category: string;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['prompts']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['prompts']['Insert']>;
      };
      settings: {
        Row: {
          id: string;
          user_id: string;
          key: string;
          value: Record<string, any>;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['settings']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['settings']['Insert']>;
      };
    };
    Views: {};
    Functions: {};
  };
}

class SupabaseService {
  private static instance: SupabaseService;
  private client: SupabaseClient<Database> | null = null;
  private isInitialized = false;

  private constructor() {}

  static getInstance(): SupabaseService {
    if (!SupabaseService.instance) {
      SupabaseService.instance = new SupabaseService();
    }
    return SupabaseService.instance;
  }

  /**
   * Initialize Supabase client with environment variables
   */
  initialize(): SupabaseClient<Database> {
    if (this.isInitialized && this.client) {
      return this.client;
    }

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      // Fallback to mock mode if not configured
      logService.log(LogLevel.WARN, 'Supabase not configured, running in mock mode');
      throw new Error('Supabase configuration missing. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
    }

    try {
      this.client = createClient<Database>(supabaseUrl, supabaseAnonKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
          storage: window.localStorage,
        },
      });

      this.isInitialized = true;
      logService.log(LogLevel.INFO, 'Supabase client initialized successfully');
      return this.client;
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to initialize Supabase client', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get initialized Supabase client
   */
  getClient(): SupabaseClient<Database> {
    if (!this.client) {
      return this.initialize();
    }
    return this.client;
  }

  /**
   * Check if Supabase is properly configured
   */
  isConfigured(): boolean {
    return !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
  }

  /**
   * Test database connection
   */
  async testConnection(): Promise<boolean> {
    try {
      if (!this.isConfigured()) {
        return false;
      }

      const client = this.getClient();
      const { error } = await client.from('users').select('id').limit(1);

      if (error) {
        logService.log(LogLevel.ERROR, 'Database connection test failed', { error: error.message });
        return false;
      }

      logService.log(LogLevel.INFO, 'Database connection test successful');
      return true;
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Database connection test error', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return false;
    }
  }
}

export const supabaseService = SupabaseService.getInstance();

/**
 * Helper function to get Supabase client
 */
export const getSupabaseClient = () => {
  try {
    return supabaseService.getClient();
  } catch (error) {
    // Return null if not configured to allow graceful fallback
    return null;
  }
};
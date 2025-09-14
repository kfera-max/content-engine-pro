/**
 * Production Authentication Service with Supabase
 */

import { getSupabaseClient } from './client';
import { logService } from '../logService';
import { LogLevel } from '../../types';
import type { User } from '../../types';

export interface AuthUser {
  id: string;
  email: string;
  username?: string;
  tier: 'Free' | 'Starter' | 'Pro' | 'Mastermind';
  metadata?: Record<string, any>;
  created_at?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignUpCredentials extends LoginCredentials {
  username: string;
  tier?: 'Free' | 'Starter' | 'Pro' | 'Mastermind';
}

class AuthService {
  private static instance: AuthService;
  private currentUser: AuthUser | null = null;

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  /**
   * Initialize auth service and check for existing session
   */
  async initialize(): Promise<AuthUser | null> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to localStorage mock auth
      const storedUser = localStorage.getItem('cep-user-v2');
      if (storedUser) {
        this.currentUser = JSON.parse(storedUser);
        return this.currentUser;
      }
      return null;
    }

    try {
      const { data: { user }, error } = await client.auth.getUser();

      if (error || !user) {
        this.currentUser = null;
        return null;
      }

      // Fetch user profile from custom users table
      const { data: profile, error: profileError } = await client
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError || !profile) {
        logService.log(LogLevel.WARN, 'User profile not found', { userId: user.id });
        this.currentUser = {
          id: user.id,
          email: user.email || '',
          tier: 'Free',
        };
      } else {
        this.currentUser = {
          id: profile.id,
          email: profile.email,
          username: profile.username,
          tier: profile.tier,
          metadata: profile.metadata,
          created_at: profile.created_at,
        };
      }

      logService.log(LogLevel.INFO, 'Auth session restored', { userId: this.currentUser.id });
      return this.currentUser;
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to initialize auth', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return null;
    }
  }

  /**
   * Sign up a new user
   */
  async signUp(credentials: SignUpCredentials): Promise<AuthUser> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to mock signup
      const newUser: AuthUser = {
        id: crypto.randomUUID(),
        email: credentials.email,
        username: credentials.username,
        tier: credentials.tier || 'Free',
        created_at: new Date().toISOString(),
      };
      localStorage.setItem('cep-user-v2', JSON.stringify(newUser));
      this.currentUser = newUser;
      return newUser;
    }

    try {
      // Create auth user
      const { data: authData, error: authError } = await client.auth.signUp({
        email: credentials.email,
        password: credentials.password,
        options: {
          data: {
            username: credentials.username,
          },
        },
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('User creation failed');

      // Create profile in custom users table
      const { data: profile, error: profileError } = await client
        .from('users')
        .insert({
          id: authData.user.id,
          email: credentials.email,
          username: credentials.username,
          tier: credentials.tier || 'Free',
          metadata: {},
        })
        .select()
        .single();

      if (profileError) {
        logService.log(LogLevel.ERROR, 'Failed to create user profile', {
          error: profileError.message,
          userId: authData.user.id,
        });
        // Continue with basic user data
      }

      this.currentUser = {
        id: authData.user.id,
        email: credentials.email,
        username: credentials.username,
        tier: credentials.tier || 'Free',
        created_at: new Date().toISOString(),
      };

      logService.log(LogLevel.INFO, 'User signed up successfully', {
        userId: this.currentUser.id,
        email: credentials.email,
      });

      return this.currentUser;
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Sign up failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        email: credentials.email,
      });
      throw error;
    }
  }

  /**
   * Sign in an existing user
   */
  async signIn(credentials: LoginCredentials): Promise<AuthUser> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to mock signin
      const mockUsers = [
        { id: '1', email: 'admin@example.com', username: 'admin', password: 'admin123', tier: 'Mastermind' as const },
        { id: '2', email: 'demo@example.com', username: 'demo', password: 'demo123', tier: 'Pro' as const },
      ];

      const mockUser = mockUsers.find(u => u.email === credentials.email && u.password === credentials.password);
      if (!mockUser) {
        throw new Error('Invalid email or password');
      }

      const user: AuthUser = {
        id: mockUser.id,
        email: mockUser.email,
        username: mockUser.username,
        tier: mockUser.tier,
      };
      localStorage.setItem('cep-user-v2', JSON.stringify(user));
      this.currentUser = user;
      return user;
    }

    try {
      const { data: authData, error: authError } = await client.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('Sign in failed');

      // Fetch user profile
      const { data: profile, error: profileError } = await client
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profileError || !profile) {
        logService.log(LogLevel.WARN, 'User profile not found after sign in', {
          userId: authData.user.id,
        });
        this.currentUser = {
          id: authData.user.id,
          email: authData.user.email || credentials.email,
          tier: 'Free',
        };
      } else {
        this.currentUser = {
          id: profile.id,
          email: profile.email,
          username: profile.username,
          tier: profile.tier,
          metadata: profile.metadata,
          created_at: profile.created_at,
        };
      }

      logService.log(LogLevel.INFO, 'User signed in successfully', {
        userId: this.currentUser.id,
        email: credentials.email,
      });

      return this.currentUser;
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Sign in failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        email: credentials.email,
      });
      throw error;
    }
  }

  /**
   * Sign out the current user
   */
  async signOut(): Promise<void> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to mock signout
      localStorage.removeItem('cep-user-v2');
      this.currentUser = null;
      return;
    }

    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;

      this.currentUser = null;
      logService.log(LogLevel.INFO, 'User signed out successfully');
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Sign out failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Get current user
   */
  getCurrentUser(): AuthUser | null {
    return this.currentUser;
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, updates: Partial<AuthUser>): Promise<AuthUser> {
    const client = getSupabaseClient();

    if (!client) {
      // Fallback to mock update
      if (this.currentUser && this.currentUser.id === userId) {
        this.currentUser = { ...this.currentUser, ...updates };
        localStorage.setItem('cep-user-v2', JSON.stringify(this.currentUser));
        return this.currentUser;
      }
      throw new Error('User not found');
    }

    try {
      const { data, error } = await client
        .from('users')
        .update({
          username: updates.username,
          tier: updates.tier,
          metadata: updates.metadata,
        })
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;

      this.currentUser = {
        id: data.id,
        email: data.email,
        username: data.username,
        tier: data.tier,
        metadata: data.metadata,
        created_at: data.created_at,
      };

      logService.log(LogLevel.INFO, 'User profile updated', { userId });
      return this.currentUser;
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to update user profile', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
      });
      throw error;
    }
  }

  /**
   * Reset password request
   */
  async resetPassword(email: string): Promise<void> {
    const client = getSupabaseClient();

    if (!client) {
      // Mock reset password
      logService.log(LogLevel.INFO, 'Password reset email sent (mock)', { email });
      return;
    }

    try {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;

      logService.log(LogLevel.INFO, 'Password reset email sent', { email });
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to send password reset email', {
        error: error instanceof Error ? error.message : 'Unknown error',
        email,
      });
      throw error;
    }
  }

  /**
   * Update password
   */
  async updatePassword(newPassword: string): Promise<void> {
    const client = getSupabaseClient();

    if (!client) {
      logService.log(LogLevel.INFO, 'Password updated (mock)');
      return;
    }

    try {
      const { error } = await client.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      logService.log(LogLevel.INFO, 'Password updated successfully');
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Failed to update password', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Check if user has permission for a feature
   */
  hasPermission(feature: string): boolean {
    if (!this.currentUser) return false;

    const tierPermissions: Record<string, string[]> = {
      Free: ['content-engine'],
      Starter: ['content-engine', 'ai-consultant'],
      Pro: ['content-engine', 'ai-consultant', 'youtube-analyzer', 'api-monitoring'],
      Mastermind: [
        'content-engine',
        'ai-consultant',
        'youtube-analyzer',
        'api-monitoring',
        'viral-shorts-generator',
        'viral-marketing-shorts',
        'product-manager',
      ],
    };

    return tierPermissions[this.currentUser.tier]?.includes(feature) || false;
  }
}

export const authService = AuthService.getInstance();
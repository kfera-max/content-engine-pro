import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserTier } from '../types';
import { logService } from '../services/logService';
import { LogLevel } from '../types';
import { emailService } from '../services/emailService';
import { checkIpAccess, logIpAccess } from '../services/ipSecurityService';
import { authService } from '../services/supabase/auth';
import { migrationService } from '../services/supabase/migration';
import type { AuthUser } from '../services/supabase/auth';

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  signUp: (email: string, name: string, password: string) => Promise<void>;
  logout: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  handleUserTierChange: (userId: string, newTier: UserTier) => void;
  deleteUser: (userId: string) => void;
  checkUserExists: (email: string) => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<void>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<void>;
  registerUser: (email: string, name: string, password: string, tier: UserTier) => Promise<void>;
  isSupabaseEnabled: boolean;
  isMigrationNeeded: boolean;
  migrateToSupabase: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isSupabaseEnabled, setIsSupabaseEnabled] = useState(false);
  const [isMigrationNeeded, setIsMigrationNeeded] = useState(false);

  // Convert AuthUser to User
  const authUserToUser = (authUser: AuthUser): User => {
    return {
      id: authUser.id,
      email: authUser.email,
      name: authUser.username || authUser.email.split('@')[0],
      tier: authUser.tier === 'Mastermind' ? UserTier.SUPER_ADMIN :
            authUser.tier === 'Pro' ? UserTier.PREMIUM :
            authUser.tier === 'Starter' ? UserTier.BASIC :
            UserTier.FREE,
      joinDate: authUser.created_at || new Date().toISOString(),
      password: '' // Password not exposed from Supabase
    };
  };

  // Convert UserTier to Supabase tier
  const userTierToSupabaseTier = (tier: UserTier): 'Free' | 'Starter' | 'Pro' | 'Mastermind' => {
    switch (tier) {
      case UserTier.SUPER_ADMIN:
        return 'Mastermind';
      case UserTier.ADMIN:
      case UserTier.PREMIUM:
        return 'Pro';
      case UserTier.BASIC:
        return 'Starter';
      default:
        return 'Free';
    }
  };

  // Initialize auth on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        // Try to initialize Supabase auth
        const authUser = await authService.initialize();

        if (authUser) {
          // Supabase is configured and user is logged in
          setIsSupabaseEnabled(true);
          const user = authUserToUser(authUser);
          setCurrentUser(user);

          // Check if migration is needed
          const needsMigration = await migrationService.isMigrationNeeded();
          setIsMigrationNeeded(needsMigration);

          logService.log(LogLevel.INFO, 'Supabase auth initialized', { userId: user.id });
        } else {
          // Check for localStorage fallback
          const storedUser = localStorage.getItem('cep-user-v2');
          const sessionUser = sessionStorage.getItem('cep-user-v2-session');

          if (storedUser || sessionUser) {
            const userFromStorage = JSON.parse(storedUser || sessionUser || '{}');

            // Check IP access
            const ipCheck = await checkIpAccess(userFromStorage.tier);
            if (ipCheck.allowed) {
              setCurrentUser(userFromStorage);
              logIpAccess(userFromStorage.email, ipCheck.ip, true, userFromStorage.tier);

              // Check if migration is needed
              const needsMigration = await migrationService.isMigrationNeeded();
              setIsMigrationNeeded(needsMigration);
            } else {
              localStorage.removeItem('cep-user-v2');
              sessionStorage.removeItem('cep-user-v2-session');
              logService.log(LogLevel.WARN, 'IP access denied', { ip: ipCheck.ip });
            }
          }
        }
      } catch (error) {
        logService.log(LogLevel.ERROR, 'Failed to initialize auth', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });

        // Fallback to localStorage
        const storedUser = localStorage.getItem('cep-user-v2');
        if (storedUser) {
          setCurrentUser(JSON.parse(storedUser));
        }
      }
    };

    initAuth();
  }, []);

  const logout = async () => {
    if (currentUser) {
      logService.log(LogLevel.INFO, 'User logged out', { userId: currentUser.id });
    }

    if (isSupabaseEnabled) {
      try {
        await authService.signOut();
      } catch (error) {
        logService.log(LogLevel.ERROR, 'Supabase signout failed', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    localStorage.removeItem('cep-user-v2');
    sessionStorage.removeItem('cep-user-v2-session');
    setCurrentUser(null);
  };

  const login = async (email: string, password: string, rememberMe: boolean): Promise<void> => {
    // Check IP access first
    const ipCheck = await checkIpAccess(UserTier.FREE);

    if (!ipCheck.allowed) {
      logIpAccess(email, ipCheck.ip, false, UserTier.FREE);
      throw new Error(`Access denied from your IP address (${ipCheck.ip})`);
    }

    if (isSupabaseEnabled) {
      try {
        // Try Supabase login
        const authUser = await authService.signIn({ email, password });
        const user = authUserToUser(authUser);

        setCurrentUser(user);
        logIpAccess(email, ipCheck.ip, true, user.tier);
        logService.log(LogLevel.INFO, 'User logged in via Supabase', { userId: user.id });

        // Check if migration is needed
        const needsMigration = await migrationService.isMigrationNeeded();
        setIsMigrationNeeded(needsMigration);
      } catch (error) {
        logService.log(LogLevel.WARN, 'Supabase login failed', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        throw error;
      }
    } else {
      // Fallback to mock auth
      const mockUsers = [
        { id: 'admin-001', email: 'admin@wizu.kr', name: 'Super Admin', tier: UserTier.SUPER_ADMIN, joinDate: '2023-08-15T09:00:00Z', password: 'password123' },
        { id: 'user-123', email: 'user@example.com', name: 'John Doe', tier: UserTier.PREMIUM, joinDate: '2023-10-26T10:00:00Z', password: 'password123' },
      ];

      const user = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

      if (!user) {
        throw new Error('Invalid email or password');
      }

      if (rememberMe) {
        localStorage.setItem('cep-user-v2', JSON.stringify(user));
        sessionStorage.removeItem('cep-user-v2-session');
      } else {
        sessionStorage.setItem('cep-user-v2-session', JSON.stringify(user));
        localStorage.removeItem('cep-user-v2');
      }

      setCurrentUser(user);
      logIpAccess(email, ipCheck.ip, true, user.tier);
      logService.log(LogLevel.INFO, 'User logged in via mock auth', { userId: user.id });
    }
  };

  const signUp = async (email: string, name: string, password: string): Promise<void> => {
    if (isSupabaseEnabled) {
      try {
        const authUser = await authService.signUp({
          email,
          password,
          username: name,
          tier: 'Free'
        });

        const user = authUserToUser(authUser);
        setCurrentUser(user);

        logService.log(LogLevel.INFO, 'New user signed up via Supabase', { userId: user.id });
      } catch (error) {
        logService.log(LogLevel.ERROR, 'Supabase signup failed', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        throw error;
      }
    } else {
      // Fallback to mock signup
      const newUser: User = {
        id: `user-${Date.now()}`,
        email,
        name,
        tier: UserTier.FREE,
        joinDate: new Date().toISOString(),
        password
      };

      const existingUsers = JSON.parse(localStorage.getItem('cep-mock-users-v2') || '[]');
      if (existingUsers.some((u: User) => u.email.toLowerCase() === email.toLowerCase())) {
        throw new Error('An account with this email already exists');
      }

      existingUsers.push(newUser);
      localStorage.setItem('cep-mock-users-v2', JSON.stringify(existingUsers));
      localStorage.setItem('cep-user-v2', JSON.stringify(newUser));

      setCurrentUser(newUser);
      logService.log(LogLevel.INFO, 'New user signed up via mock auth', { userId: newUser.id });
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<void> => {
    if (!currentUser) {
      throw new Error('No user is logged in');
    }

    if (isSupabaseEnabled) {
      try {
        await authService.updatePassword(newPassword);
        logService.log(LogLevel.INFO, 'Password changed via Supabase', { userId: currentUser.id });
      } catch (error) {
        logService.log(LogLevel.ERROR, 'Failed to change password', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        throw error;
      }
    } else {
      // Mock password change
      logService.log(LogLevel.INFO, 'Password changed (mock)', { userId: currentUser.id });
    }
  };

  const checkUserExists = async (email: string): Promise<boolean> => {
    if (isSupabaseEnabled) {
      // Would need to implement a server-side check for this
      return false;
    }

    const mockUsers = JSON.parse(localStorage.getItem('cep-mock-users-v2') || '[]');
    return mockUsers.some((u: User) => u.email.toLowerCase() === email.toLowerCase());
  };

  const requestPasswordReset = async (email: string): Promise<void> => {
    if (isSupabaseEnabled) {
      try {
        await authService.resetPassword(email);
        logService.log(LogLevel.INFO, 'Password reset email sent via Supabase', { email });
      } catch (error) {
        logService.log(LogLevel.ERROR, 'Failed to send password reset', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        throw error;
      }
    } else {
      // Mock password reset
      await emailService.sendPasswordResetEmail(email, '123456');
      logService.log(LogLevel.INFO, 'Password reset email sent (mock)', { email });
    }
  };

  const resetPassword = async (email: string, code: string, newPassword: string): Promise<void> => {
    if (isSupabaseEnabled) {
      // This would be handled by Supabase magic link
      logService.log(LogLevel.INFO, 'Password reset via Supabase', { email });
    } else {
      // Mock password reset
      logService.log(LogLevel.INFO, 'Password reset (mock)', { email });
    }
  };

  const handleUserTierChange = (userId: string, newTier: UserTier) => {
    if (!currentUser) return;

    if (isSupabaseEnabled) {
      // Would need to implement server-side tier update
      logService.log(LogLevel.INFO, 'Tier change requested', { userId, newTier });
    } else {
      // Mock tier change
      if (currentUser.id === userId) {
        const updatedUser = { ...currentUser, tier: newTier };
        setCurrentUser(updatedUser);
        localStorage.setItem('cep-user-v2', JSON.stringify(updatedUser));
      }
    }
  };

  const deleteUser = (userId: string) => {
    if (currentUser?.id === userId) {
      alert('Error: You cannot delete your own account');
      return;
    }

    if (isSupabaseEnabled) {
      // Would need server-side implementation
      logService.log(LogLevel.WARN, 'User deletion requested', { userId });
    } else {
      // Mock user deletion
      logService.log(LogLevel.WARN, 'User deleted (mock)', { userId });
    }
  };

  const registerUser = async (email: string, name: string, password: string, tier: UserTier): Promise<void> => {
    if (currentUser?.tier !== UserTier.SUPER_ADMIN) {
      throw new Error('Only Super Admin can register new users');
    }

    if (isSupabaseEnabled) {
      try {
        await authService.signUp({
          email,
          password,
          username: name,
          tier: userTierToSupabaseTier(tier)
        });
        logService.log(LogLevel.INFO, 'User registered via Supabase', { email, tier });
      } catch (error) {
        logService.log(LogLevel.ERROR, 'Failed to register user', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        throw error;
      }
    } else {
      // Mock user registration
      await signUp(email, name, password);
      logService.log(LogLevel.INFO, 'User registered (mock)', { email, tier });
    }
  };

  const migrateToSupabase = async () => {
    if (!currentUser || !isSupabaseEnabled) {
      throw new Error('Migration not available');
    }

    try {
      // Create backup first
      await migrationService.createBackup();

      // Perform migration
      const result = await migrationService.migrateAllData(currentUser.id);

      if (result.success) {
        setIsMigrationNeeded(false);
        logService.log(LogLevel.INFO, 'Migration completed successfully', {
          migrated: result.migrated
        });
      } else {
        throw new Error(`Migration failed: ${result.errors.join(', ')}`);
      }
    } catch (error) {
      logService.log(LogLevel.ERROR, 'Migration failed', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  };

  const value = {
    currentUser,
    users,
    setUsers,
    login,
    signUp,
    logout,
    changePassword,
    handleUserTierChange,
    deleteUser,
    checkUserExists,
    requestPasswordReset,
    resetPassword,
    registerUser,
    isSupabaseEnabled,
    isMigrationNeeded,
    migrateToSupabase
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
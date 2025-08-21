import React, { createContext, useContext, useState, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { User, UserTier } from '../types';
import { logService } from '../services/logService';
import { LogLevel } from '../types';
import { emailService } from '../services/emailService';
import { checkIpAccess, logIpAccess } from '../services/ipSecurityService';

const MOCK_USERS: User[] = [
  { id: 'admin-001', email: 'admin@wizu.kr', name: 'Super Admin', tier: UserTier.SUPER_ADMIN, joinDate: '2023-08-15T09:00:00Z', password: 'password123' },
  { id: 'user-123', email: 'user@example.com', name: 'John Doe', tier: UserTier.PREMIUM, joinDate: '2023-10-26T10:00:00Z', password: 'password123' },
  { id: 'user-456', email: 'new.user@example.com', name: 'Jane Smith', tier: UserTier.FREE, joinDate: '2023-11-15T14:30:00Z', password: 'password123' },
  { id: 'user-789', email: 'pro.member@example.com', name: 'Peter Jones', tier: UserTier.BASIC, joinDate: '2023-09-01T08:00:00Z', password: 'password123' },
  { id: 'admin-002', email: 'another.admin@example.com', name: 'Admin User', tier: UserTier.ADMIN, joinDate: '2023-08-20T11:00:00Z', password: 'password123' },
];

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
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useLocalStorage<User[]>('cep-mock-users-v2', MOCK_USERS);
  
  const logout = () => {
    if (currentUser) {
       logService.log(LogLevel.INFO, 'User logged out.', { userId: currentUser.id });
    }
    localStorage.removeItem('cep-user-v2');
    sessionStorage.removeItem('cep-user-v2-session');
    setCurrentUser(null);
  };

  useEffect(() => {
    let userFromStorage: User | null = null;
    try {
      const storedUser = localStorage.getItem('cep-user-v2');
      if (storedUser) {
        userFromStorage = JSON.parse(storedUser);
      } else {
        const sessionUser = sessionStorage.getItem('cep-user-v2-session');
        if (sessionUser) {
          userFromStorage = JSON.parse(sessionUser);
        }
      }
      
      if (userFromStorage) {
        // Ensure the session user data is fresh from the main user list
        const freshUser = users.find(u => u.id === userFromStorage!.id);
        if (freshUser) {
          // Check IP access for restored session
          checkIpAccess(freshUser.tier).then(ipCheck => {
            if (!ipCheck.allowed) {
              logIpAccess(freshUser.email, ipCheck.ip, false, freshUser.tier);
              logService.log(LogLevel.WARN, `Session restoration denied due to IP restriction for ${freshUser.email} from ${ipCheck.ip}`, { userId: freshUser.id });
              logout();
              alert(`Access denied from your IP address (${ipCheck.ip}). Please login from an authorized location.`);
            } else {
              logIpAccess(freshUser.email, ipCheck.ip, true, freshUser.tier);
              setCurrentUser(freshUser);
              logService.log(LogLevel.INFO, `User session restored from IP ${ipCheck.ip}.`, { userId: freshUser.id });
            }
          });
        } else {
          // The user in storage no longer exists, so log them out.
          logout();
          logService.log(LogLevel.WARN, `Session for non-existent user ID ${userFromStorage.id} cleared.`, { userId: 'System' });
        }
      }
    } catch (error) {
      console.error("Failed to restore user session:", error);
      logout();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount to restore session


  const login = async (email: string, password: string, rememberMe: boolean): Promise<void> => {
    return new Promise(async (resolve, reject) => {
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

        if (user && user.password === password) {
            // Check IP access
            const ipCheck = await checkIpAccess(user.tier);
            logIpAccess(email, ipCheck.ip, ipCheck.allowed, user.tier);
            
            if (!ipCheck.allowed) {
                logService.log(LogLevel.WARN, `Login denied due to IP restriction for ${email} from ${ipCheck.ip}`, { userId: user.id });
                reject(new Error(`Access denied from your IP address (${ipCheck.ip}). Please contact administrator.`));
                return;
            }
            
            if (rememberMe) {
                localStorage.setItem('cep-user-v2', JSON.stringify(user));
                sessionStorage.removeItem('cep-user-v2-session');
            } else {
                sessionStorage.setItem('cep-user-v2-session', JSON.stringify(user));
                localStorage.removeItem('cep-user-v2');
            }
            setCurrentUser(user);
            logService.log(LogLevel.INFO, `User logged in from IP ${ipCheck.ip}.`, { userId: user.id });
            resolve();
        } else {
            logService.log(LogLevel.WARN, `Failed login attempt for email: ${email}.`);
            reject(new Error("Invalid email or password."));
        }
    });
  };

  const signUp = async (email: string, name: string, password: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
            logService.log(LogLevel.WARN, `Sign up failed: email ${email} already exists.`);
            reject(new Error("An account with this email already exists."));
            return;
        }

        const newUser: User = {
            id: `user-${Date.now()}`,
            email: email,
            name: name,
            tier: UserTier.FREE, // FIX: Default new users to the 'Free' tier.
            joinDate: new Date().toISOString(),
            password: password
        };

        setUsers(prev => [...prev, newUser]); // FIX: Add the new user to the global list so they appear in User Management.
        
        // Persist new user's session by default
        localStorage.setItem('cep-user-v2', JSON.stringify(newUser));
        sessionStorage.removeItem('cep-user-v2-session');
        
        setCurrentUser(newUser);
        logService.log(LogLevel.INFO, 'New user signed up and logged in.', { userId: newUser.id });
        resolve();
    });
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<void> => {
      if (!currentUser) {
          throw new Error("No user is logged in.");
      }

      const userInDb = users.find(u => u.id === currentUser.id);

      if (!userInDb || userInDb.password !== currentPassword) {
          logService.log(LogLevel.WARN, 'Password change failed: Incorrect current password.', { userId: currentUser.id });
          throw new Error("The current password you entered is incorrect.");
      }
      
      const updatedUsers = users.map(u => 
          u.id === currentUser.id ? { ...u, password: newPassword } : u
      );
      setUsers(updatedUsers);

      const updatedCurrentUser = { ...currentUser, password: newPassword };
      setCurrentUser(updatedCurrentUser);
      
      if (localStorage.getItem('cep-user-v2')) {
          localStorage.setItem('cep-user-v2', JSON.stringify(updatedCurrentUser));
      }
      if (sessionStorage.getItem('cep-user-v2-session')) {
          sessionStorage.setItem('cep-user-v2-session', JSON.stringify(updatedCurrentUser));
      }

      logService.log(LogLevel.INFO, 'User changed their password successfully.', { userId: currentUser.id });
  };

  const checkUserExists = async (email: string): Promise<boolean> => {
    return users.some(u => u.email.toLowerCase() === email.toLowerCase());
  };

  const requestPasswordReset = async (email: string): Promise<void> => {
    const userExists = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!userExists) {
      logService.log(LogLevel.WARN, `Password reset request for non-existent email: ${email}.`);
      throw new Error("An account with this email address does not exist.");
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = Date.now() + 10 * 60 * 1000; // 10 minutes

    const updatedUsers = users.map(u => 
      u.id === userExists.id ? { ...u, passwordResetCode: { code, expiry } } : u
    );
    setUsers(updatedUsers);
    
    // Send email via the email service
    await emailService.sendPasswordResetEmail(email, code);

    logService.log(LogLevel.INFO, `Password reset email sent for ${email}.`, { userId: userExists.id });
  };

  const resetPassword = async (email: string, code: string, newPassword: string): Promise<void> => {
      const userInDb = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      
      if (!userInDb) {
          logService.log(LogLevel.WARN, `Password reset failed for ${email}: User not found.`);
          throw new Error("User not found.");
      }
      
      const { passwordResetCode } = userInDb;

      if (!passwordResetCode || passwordResetCode.code !== code) {
          logService.log(LogLevel.WARN, `Password reset failed for ${email}: Invalid reset code.`);
          throw new Error("The reset code is incorrect. Please try again.");
      }

      if (Date.now() > passwordResetCode.expiry) {
          logService.log(LogLevel.WARN, `Password reset failed for ${email}: Expired reset code.`);
          throw new Error("The reset code has expired. Please request a new one.");
      }

      // If we got here, the code is valid.
      const updatedUsers = users.map(u => {
          if (u.id === userInDb.id) {
              const { passwordResetCode, ...userWithoutResetCode } = u as any; // Use any to bypass TS check for optional prop
              return { ...userWithoutResetCode, password: newPassword };
          }
          return u;
      });

      setUsers(updatedUsers);

      logService.log(LogLevel.INFO, `Password successfully reset for email: ${email}.`, { userId: userInDb.id });
  };
  
  const handleUserTierChange = (userId: string, newTier: UserTier) => {
    const updatedUsers = users.map(u => u.id === userId ? { ...u, tier: newTier } : u);
    setUsers(updatedUsers);

    logService.log(LogLevel.INFO, `Admin changed tier for user ${userId} to ${newTier}.`, { userId: currentUser?.id });
    
    if (currentUser?.id === userId) {
        const updatedSelf = updatedUsers.find(u => u.id === userId)!;
        setCurrentUser(updatedSelf);
        
        if (localStorage.getItem('cep-user-v2')) {
          localStorage.setItem('cep-user-v2', JSON.stringify(updatedSelf));
        }
        if (sessionStorage.getItem('cep-user-v2-session')) {
          sessionStorage.setItem('cep-user-v2-session', JSON.stringify(updatedSelf));
        }
    }
  };
  
  const deleteUser = (userId: string) => {
    if (currentUser?.id === userId) {
      logService.log(LogLevel.ERROR, 'Admin attempted to delete their own account.', { userId: currentUser.id });
      alert("Error: You cannot delete your own account.");
      return;
    }
    setUsers(prevUsers => prevUsers.filter(user => user.id !== userId));
    logService.log(LogLevel.WARN, `Admin deleted user account: ${userId}.`, { userId: currentUser?.id });
  };

  const registerUser = async (email: string, name: string, password: string, tier: UserTier): Promise<void> => {
    // Check if user is Super Admin
    if (currentUser?.tier !== UserTier.SUPER_ADMIN) {
      throw new Error("Only Super Admin can register new users.");
    }

    // Check if email already exists
    const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      throw new Error("A user with this email already exists.");
    }

    // Generate new user ID
    const newUserId = `user-${Date.now()}`;
    
    // Create new user
    const newUser: User = {
      id: newUserId,
      email,
      name,
      password,
      tier,
      joinDate: new Date().toISOString()
    };

    // Add to users list
    setUsers(prevUsers => [...prevUsers, newUser]);
    
    logService.log(LogLevel.INFO, `Super Admin registered new user: ${email} with tier ${tier}.`, { userId: currentUser.id });
  };

  const value = { currentUser, users, setUsers, login, signUp, logout, changePassword, handleUserTierChange, deleteUser, checkUserExists, requestPasswordReset, resetPassword, registerUser };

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
import React, { useState } from 'react';
import type { Platform, WordPressAccount, XAccount, BloggerAccount, TistoryAccount, ThreadsAccount, PlatformAccount } from '../../../types';
import { useAuth } from '../../../contexts/AuthContext';
import { useSettings } from '../../../contexts/SettingsContext';
import { TrashIcon } from '../../icons/TrashIcon';
import { EditIcon } from '../../icons/EditIcon';
import { PlusIcon } from '../../icons/PlusIcon';

const platformOptions: Platform[] = ['WordPress', 'Blogger', 'Tistory', 'Threads', 'X'];

const initialPlatformFormData = {
    WordPress: { id: '', platform: 'WordPress' as const, websiteUrl: '', username: '', appPassword: '' },
    Blogger: { id: '', platform: 'Blogger' as const, authenticatedAccount: '', blogId: '' },
    Tistory: { id: '', platform: 'Tistory' as const, blogName: '', clientId: '', clientSecret: '' },
    Threads: { id: '', platform: 'Threads' as const, appId: '', accessToken: '' },
    X: { id: '', platform: 'X' as const, apiKey: '', apiSecret: '', accessToken: '', accessTokenSecret: '' },
};

const UserTab: React.FC = () => {
  const { currentUser, changePassword } = useAuth();
  const { accounts, setAccounts, userConfigs, setUserConfigs } = useSettings();

  const currentUserSafe = currentUser!;
  const userConfig = userConfigs[currentUserSafe.id] || { notionApiKey: '', notionDatabaseId: '' };

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordMessage, setPasswordMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false, app: false });
  const [showApiKeys, setShowApiKeys] = useState({
    clientSecret: false,
    accessToken: false,
    apiSecret: false,
    accessTokenSecret: false,
    notionApiKey: false
  });
  
  const [editingAccount, setEditingAccount] = useState<PlatformAccount | null>(null);
  const [platformForm, setPlatformForm] = useState<PlatformAccount>(initialPlatformFormData.WordPress);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionTestResult, setConnectionTestResult] = useState<{type: 'success' | 'error', message: string} | null>(null);
  const [testingNotion, setTestingNotion] = useState(false);
  const [notionTestResult, setNotionTestResult] = useState<{type: 'success' | 'error', message: string} | null>(null);

  const resetPasswordForm = () => {
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setPasswordMessage(null);
  };

  const handlePasswordFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        setPasswordMessage({ type: 'error', text: 'New passwords do not match.' });
        return;
    }
    if (passwordForm.newPassword.length < 8) {
        setPasswordMessage({ type: 'error', text: 'New password must be at least 8 characters long.' });
        return;
    }
    try {
        await changePassword(passwordForm.currentPassword, passwordForm.newPassword);
        setPasswordMessage({ type: 'success', text: 'Password updated successfully!' });
        resetPasswordForm();
    } catch (error) {
        setPasswordMessage({ type: 'error', text: (error as Error).message });
    }
  };
  
  const handleUserConfigChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setUserConfigs(prev => ({ ...prev, [currentUserSafe.id]: { ...userConfig, [e.target.name]: e.target.value }}));
  };
  
  const resetPlatformForm = () => {
      setEditingAccount(null);
      setPlatformForm(initialPlatformFormData.WordPress);
  };

  const handlePlatformTypeChange = (platform: Platform) => {
      setPlatformForm(initialPlatformFormData[platform]);
  };

  const handlePlatformFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setPlatformForm(prev => ({ ...prev, [name]: value }));
  };

  const handleAccountSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (editingAccount) {
          setAccounts(accounts.map(acc => acc.id === editingAccount.id ? { ...platformForm, id: editingAccount.id } : acc));
      } else {
          setAccounts([...accounts, { ...platformForm, id: `acc-${Date.now()}` }]);
      }
      resetPlatformForm();
  };

  const handleEditAccount = (account: PlatformAccount) => {
      setEditingAccount(account);
      setPlatformForm(account);
  };
  
  const handleDeleteAccount = (id: string) => {
      setAccounts(accounts.filter(acc => acc.id !== id));
  };

  const testWordPressConnection = async () => {
    setTestingConnection(true);
    setConnectionTestResult(null);
    
    const wpAccount = platformForm as WordPressAccount;
    
    if (!wpAccount.websiteUrl || !wpAccount.username || !wpAccount.appPassword) {
      setConnectionTestResult({ type: 'error', message: 'Please fill in all fields' });
      setTestingConnection(false);
      return;
    }

    try {
      // Test WordPress REST API connection
      const authString = btoa(`${wpAccount.username}:${wpAccount.appPassword}`);
      const response = await fetch(`${wpAccount.websiteUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${authString}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const userData = await response.json();
        setConnectionTestResult({ 
          type: 'success', 
          message: `✅ Successfully connected as ${userData.name || userData.slug}` 
        });
      } else if (response.status === 401) {
        setConnectionTestResult({ 
          type: 'error', 
          message: '❌ Authentication failed. Please check your username and application password.' 
        });
      } else {
        setConnectionTestResult({ 
          type: 'error', 
          message: `❌ Connection failed. Status: ${response.status}` 
        });
      }
    } catch (error) {
      setConnectionTestResult({ 
        type: 'error', 
        message: `❌ Failed to connect. Make sure the URL is correct and CORS is enabled.` 
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const testNotionConnection = async () => {
    setTestingNotion(true);
    setNotionTestResult(null);

    if (!userConfig.notionApiKey || !userConfig.notionDatabaseId) {
      setNotionTestResult({ type: 'error', message: 'Please fill in both API Key and Database ID' });
      setTestingNotion(false);
      return;
    }

    try {
      // Test via proxy server
      const response = await fetch(`http://${window.location.hostname}:3001/api/notion/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: userConfig.notionApiKey,
          databaseId: userConfig.notionDatabaseId
        })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setNotionTestResult({ 
          type: 'success', 
          message: `✅ Successfully connected to database: ${result.title || 'Notion Database'}` 
        });
      } else {
        setNotionTestResult({ 
          type: 'error', 
          message: `❌ ${result.error || 'Failed to connect to Notion'}` 
        });
      }
    } catch (error) {
      setNotionTestResult({ 
        type: 'error', 
        message: '❌ Failed to connect. Make sure the proxy server is running.' 
      });
    } finally {
      setTestingNotion(false);
    }
  };
  
  const getAccountDetail = (account: PlatformAccount) => {
    switch (account.platform) {
        case 'WordPress': return account.username;
        case 'Blogger': return account.blogId;
        case 'Tistory': return account.blogName;
        case 'Threads': return `App ID: ...${account.appId.slice(-4)}`;
        case 'X': return `API Key: ...${account.apiKey.slice(-4)}`;
        default: return '';
    }
  };

  return (
    <div className="space-y-8">
      <section>
        <h3 className="text-lg font-semibold mb-3 text-gray-200">Security</h3>
        <form onSubmit={handlePasswordSubmit} className="bg-gray-800 rounded-lg p-4 space-y-3 max-w-md">
          <p className="text-sm text-gray-400">Update your account password.</p>
          <div>
            <label className="text-sm font-medium text-gray-300 block mb-1">Current Password</label>
            <div className="relative">
              <input name="currentPassword" type={showPasswords.current ? "text" : "password"} value={passwordForm.currentPassword} onChange={handlePasswordFormChange} className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2 pr-10" required />
              <button type="button" onClick={() => setShowPasswords(prev => ({ ...prev, current: !prev.current }))} className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-200">
                {showPasswords.current ? (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-300 block mb-1">New Password</label>
            <div className="relative">
              <input name="newPassword" type={showPasswords.new ? "text" : "password"} value={passwordForm.newPassword} onChange={handlePasswordFormChange} className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2 pr-10" required />
              <button type="button" onClick={() => setShowPasswords(prev => ({ ...prev, new: !prev.new }))} className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-200">
                {showPasswords.new ? (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-300 block mb-1">Confirm New Password</label>
            <div className="relative">
              <input name="confirmPassword" type={showPasswords.confirm ? "text" : "password"} value={passwordForm.confirmPassword} onChange={handlePasswordFormChange} className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2 pr-10" required />
              <button type="button" onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))} className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-200">
                {showPasswords.confirm ? (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md font-semibold">Change Password</button>
          {passwordMessage && (
            <p className={`text-sm mt-2 ${passwordMessage.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>{passwordMessage.text}</p>
          )}
        </form>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3 text-gray-200">Personal Notion Integration</h3>
        <div className="bg-gray-800 rounded-lg p-4 space-y-3">
          <p className="text-sm text-gray-400">Your generated content will be stored here. This is separate from all other users.</p>
          <div>
            <label className="text-sm font-medium text-gray-300 block mb-1">Notion API Key</label>
            <div className="relative">
              <input name="notionApiKey" type={showApiKeys.notionApiKey ? "text" : "password"} value={userConfig.notionApiKey} onChange={handleUserConfigChange} placeholder="secret_..." className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2 pr-10" />
              <button type="button" onClick={() => setShowApiKeys(prev => ({ ...prev, notionApiKey: !prev.notionApiKey }))} className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-200">
                {showApiKeys.notionApiKey ? (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-300 block mb-1">Notion Database ID</label>
            <input name="notionDatabaseId" value={userConfig.notionDatabaseId} onChange={handleUserConfigChange} placeholder="a1b2c3d4..." className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
          </div>
          <button 
            type="button" 
            onClick={testNotionConnection}
            disabled={testingNotion}
            className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded-md font-semibold text-white transition-colors"
          >
            {testingNotion ? 'Testing Connection...' : 'Test Notion Connection'}
          </button>
          {notionTestResult && (
            <div className={`p-3 rounded-md text-sm ${
              notionTestResult.type === 'success' 
                ? 'bg-green-900/30 border border-green-600 text-green-400' 
                : 'bg-red-900/30 border border-red-600 text-red-400'
            }`}>
              {notionTestResult.message}
            </div>
          )}
        </div>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3 text-gray-200">Platform Accounts</h3>
        <div className="bg-gray-800 rounded-lg p-4">
          <form onSubmit={handleAccountSubmit} className="space-y-4 mb-4">
            <select value={platformForm.platform} onChange={(e) => handlePlatformTypeChange(e.target.value as Platform)} className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2">
              {platformOptions.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            
            {platformForm.platform === 'WordPress' && <>
              <input name="websiteUrl" value={(platformForm as WordPressAccount).websiteUrl} onChange={handlePlatformFormChange} placeholder="Website URL" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
              <input name="username" value={(platformForm as WordPressAccount).username} onChange={handlePlatformFormChange} placeholder="Username" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
              <div className="relative">
                <input name="appPassword" type={showPasswords.app ? "text" : "password"} value={(platformForm as WordPressAccount).appPassword} onChange={handlePlatformFormChange} placeholder="Application Password" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2 pr-10" />
                <button type="button" onClick={() => setShowPasswords(prev => ({ ...prev, app: !prev.app }))} className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-200">
                  {showPasswords.app ? (
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              <button 
                type="button" 
                onClick={testWordPressConnection}
                disabled={testingConnection}
                className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded-md font-semibold text-white transition-colors"
              >
                {testingConnection ? 'Testing Connection...' : 'Test Connection'}
              </button>
            </>}
            {platformForm.platform === 'Blogger' && <>
              <input name="authenticatedAccount" value={(platformForm as BloggerAccount).authenticatedAccount} onChange={handlePlatformFormChange} placeholder="Authenticated Account (e.g. user@gmail.com)" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
              <input name="blogId" value={(platformForm as BloggerAccount).blogId} onChange={handlePlatformFormChange} placeholder="Blog ID" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
            </>}
            {platformForm.platform === 'Tistory' && <>
              <input name="blogName" value={(platformForm as TistoryAccount).blogName} onChange={handlePlatformFormChange} placeholder="Blog Name (e.g., my-blog)" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
              <input name="clientId" value={(platformForm as TistoryAccount).clientId} onChange={handlePlatformFormChange} placeholder="Client ID" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
              <input name="clientSecret" type="password" value={(platformForm as TistoryAccount).clientSecret} onChange={handlePlatformFormChange} placeholder="Client Secret" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
            </>}
            {platformForm.platform === 'Threads' && <>
              <input name="appId" value={(platformForm as ThreadsAccount).appId} onChange={handlePlatformFormChange} placeholder="Meta App ID" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
              <input name="accessToken" type="password" value={(platformForm as ThreadsAccount).accessToken} onChange={handlePlatformFormChange} placeholder="Access Token" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
            </>}
            {platformForm.platform === 'X' && <>
              <input name="apiKey" value={(platformForm as XAccount).apiKey} onChange={handlePlatformFormChange} placeholder="API Key" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
              <input name="apiSecret" type="password" value={(platformForm as XAccount).apiSecret} onChange={handlePlatformFormChange} placeholder="API Secret" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
              <input name="accessToken" type="password" value={(platformForm as XAccount).accessToken} onChange={handlePlatformFormChange} placeholder="Access Token" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
              <input name="accessTokenSecret" type="password" value={(platformForm as XAccount).accessTokenSecret} onChange={handlePlatformFormChange} placeholder="Access Token Secret" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" />
            </>}
            
            {connectionTestResult && (
              <div className={`p-3 rounded-md text-sm ${
                connectionTestResult.type === 'success' 
                  ? 'bg-green-900/30 border border-green-600 text-green-400' 
                  : 'bg-red-900/30 border border-red-600 text-red-400'
              }`}>
                {connectionTestResult.message}
              </div>
            )}
            
            <div className="flex space-x-2">
              <button type="submit" className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md font-semibold">
                <PlusIcon className="h-4 w-4 mr-2" />
                {editingAccount ? 'Update Account' : 'Add Account'}
              </button>
              {editingAccount && <button type="button" onClick={resetPlatformForm} className="px-4 py-2 bg-gray-600 hover:bg-gray-500 rounded-md">Cancel</button>}
            </div>
          </form>
          <div className="space-y-2">
            {accounts.map(acc => (
              <div key={acc.id} className="flex items-center justify-between bg-gray-700 p-2 rounded-md">
                <div>
                  <span className="font-semibold">{acc.platform}</span>
                  <span className="text-gray-400 ml-2 text-sm">{getAccountDetail(acc)}</span>
                </div>
                <div className="space-x-2">
                  <button onClick={() => handleEditAccount(acc)} className="p-1 text-gray-400 hover:text-white"><EditIcon className="h-4 w-4"/></button>
                  <button onClick={() => handleDeleteAccount(acc.id)} className="p-1 text-gray-400 hover:text-red-400"><TrashIcon className="h-4 w-4"/></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default UserTab;

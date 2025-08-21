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
  
  const [editingAccount, setEditingAccount] = useState<PlatformAccount | null>(null);
  const [platformForm, setPlatformForm] = useState<PlatformAccount>(initialPlatformFormData.WordPress);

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
        <h3 className="text-lg font-semibold mb-3 text-foreground">Security</h3>
        <form onSubmit={handlePasswordSubmit} className="bg-card rounded-lg p-4 space-y-3 max-w-md">
          <p className="text-sm text-muted-foreground">Update your account password.</p>
          <div>
            <label className="text-sm font-medium text-muted-foreground block mb-1">Current Password</label>
            <input name="currentPassword" type="password" value={passwordForm.currentPassword} onChange={handlePasswordFormChange} className="w-full bg-secondary border-border rounded-md px-3 py-2" required />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground block mb-1">New Password</label>
            <input name="newPassword" type="password" value={passwordForm.newPassword} onChange={handlePasswordFormChange} className="w-full bg-secondary border-border rounded-md px-3 py-2" required />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground block mb-1">Confirm New Password</label>
            <input name="confirmPassword" type="password" value={passwordForm.confirmPassword} onChange={handlePasswordFormChange} className="w-full bg-secondary border-border rounded-md px-3 py-2" required />
          </div>
          <button type="submit" className="px-4 py-2 bg-primary hover:bg-primary/90 rounded-md font-semibold">Change Password</button>
          {passwordMessage && (
            <p className={`text-sm mt-2 ${passwordMessage.type === 'success' ? 'text-success' : 'text-destructive'}`}>{passwordMessage.text}</p>
          )}
        </form>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3 text-foreground">Personal Notion Integration</h3>
        <div className="bg-card rounded-lg p-4 space-y-3">
          <p className="text-sm text-muted-foreground">Your generated content will be stored here. This is separate from all other users.</p>
          <div>
            <label className="text-sm font-medium text-muted-foreground block mb-1">Notion API Key</label>
            <input name="notionApiKey" type="password" value={userConfig.notionApiKey} onChange={handleUserConfigChange} placeholder="secret_..." className="w-full bg-secondary border-border rounded-md px-3 py-2" />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground block mb-1">Notion Database ID</label>
            <input name="notionDatabaseId" value={userConfig.notionDatabaseId} onChange={handleUserConfigChange} placeholder="a1b2c3d4..." className="w-full bg-secondary border-border rounded-md px-3 py-2" />
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3 text-foreground">Platform Accounts</h3>
        <div className="bg-card rounded-lg p-4">
          <form onSubmit={handleAccountSubmit} className="space-y-4 mb-4">
            <select value={platformForm.platform} onChange={(e) => handlePlatformTypeChange(e.target.value as Platform)} className="w-full bg-secondary border-border rounded-md px-3 py-2">
              {platformOptions.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            
            {platformForm.platform === 'WordPress' && <>
              <input name="websiteUrl" value={(platformForm as WordPressAccount).websiteUrl} onChange={handlePlatformFormChange} placeholder="Website URL" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
              <input name="username" value={(platformForm as WordPressAccount).username} onChange={handlePlatformFormChange} placeholder="Username" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
              <input name="appPassword" type="password" value={(platformForm as WordPressAccount).appPassword} onChange={handlePlatformFormChange} placeholder="Application Password" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
            </>}
            {platformForm.platform === 'Blogger' && <>
              <input name="authenticatedAccount" value={(platformForm as BloggerAccount).authenticatedAccount} onChange={handlePlatformFormChange} placeholder="Authenticated Account (e.g. user@gmail.com)" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
              <input name="blogId" value={(platformForm as BloggerAccount).blogId} onChange={handlePlatformFormChange} placeholder="Blog ID" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
            </>}
            {platformForm.platform === 'Tistory' && <>
              <input name="blogName" value={(platformForm as TistoryAccount).blogName} onChange={handlePlatformFormChange} placeholder="Blog Name (e.g., my-blog)" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
              <input name="clientId" value={(platformForm as TistoryAccount).clientId} onChange={handlePlatformFormChange} placeholder="Client ID" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
              <input name="clientSecret" type="password" value={(platformForm as TistoryAccount).clientSecret} onChange={handlePlatformFormChange} placeholder="Client Secret" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
            </>}
            {platformForm.platform === 'Threads' && <>
              <input name="appId" value={(platformForm as ThreadsAccount).appId} onChange={handlePlatformFormChange} placeholder="Meta App ID" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
              <input name="accessToken" type="password" value={(platformForm as ThreadsAccount).accessToken} onChange={handlePlatformFormChange} placeholder="Access Token" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
            </>}
            {platformForm.platform === 'X' && <>
              <input name="apiKey" value={(platformForm as XAccount).apiKey} onChange={handlePlatformFormChange} placeholder="API Key" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
              <input name="apiSecret" type="password" value={(platformForm as XAccount).apiSecret} onChange={handlePlatformFormChange} placeholder="API Secret" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
              <input name="accessToken" type="password" value={(platformForm as XAccount).accessToken} onChange={handlePlatformFormChange} placeholder="Access Token" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
              <input name="accessTokenSecret" type="password" value={(platformForm as XAccount).accessTokenSecret} onChange={handlePlatformFormChange} placeholder="Access Token Secret" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
            </>}
            <div className="flex space-x-2">
              <button type="submit" className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-primary hover:bg-primary/90 rounded-md font-semibold">
                <PlusIcon className="h-4 w-4 mr-2" />
                {editingAccount ? 'Update Account' : 'Add Account'}
              </button>
              {editingAccount && <button type="button" onClick={resetPlatformForm} className="px-4 py-2 bg-secondary hover:bg-muted rounded-md">Cancel</button>}
            </div>
          </form>
          <div className="space-y-2">
            {accounts.map(acc => (
              <div key={acc.id} className="flex items-center justify-between bg-secondary p-2 rounded-md">
                <div>
                  <span className="font-semibold">{acc.platform}</span>
                  <span className="text-muted-foreground ml-2 text-sm">{getAccountDetail(acc)}</span>
                </div>
                <div className="space-x-2">
                  <button onClick={() => handleEditAccount(acc)} className="p-1 text-muted-foreground hover:text-foreground"><EditIcon className="h-4 w-4"/></button>
                  <button onClick={() => handleDeleteAccount(acc.id)} className="p-1 text-muted-foreground hover:text-destructive"><TrashIcon className="h-4 w-4"/></button>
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

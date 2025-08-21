import React, { useState, useEffect } from 'react';
import { UserTier } from '../types';
import { useAuth } from '../contexts/AuthContext';
import UserTab from './SettingsModal/tabs/UserTab';
import SchedulingTab from './SettingsModal/tabs/SchedulingTab';
import SystemSettingsTab from './SettingsModal/tabs/SystemSettingsTab';
import PromptManagementTab from './SettingsModal/tabs/PromptManagementTab';
import AiConsultantSettingsTab from './SettingsModal/tabs/AiConsultantSettingsTab';
import AdminStatsTab from './SettingsModal/tabs/AdminStatsTab';
import UserManagementTab from './SettingsModal/tabs/UserManagementTab';
import AdminLogsTab from './SettingsModal/tabs/AdminLogsTab';
import BackupRestoreTab from './SettingsModal/tabs/BackupRestoreTab';
import ThemeTab from './SettingsModal/tabs/ThemeTab';
import IpSecurityTab from './SettingsModal/tabs/IpSecurityTab';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export type Tab = 
  'user' | 
  'theme' |
  'scheduling' | 
  'systemSettings' | 
  'promptManagement' | 
  'aiConsultant' |
  'backupRestore' |
  'adminStats' | 
  'userManagement' | 
  'adminLogs' |
  'ipSecurity';

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('user');

  useEffect(() => {
    if (isOpen) {
      setActiveTab('user');
    }
  }, [isOpen]);

  if (!isOpen || !currentUser) return null;

  const isAdmin = currentUser.tier === UserTier.ADMIN || currentUser.tier === UserTier.SUPER_ADMIN;
  const isSuperAdmin = currentUser.tier === UserTier.SUPER_ADMIN;

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'user': return <UserTab />;
      case 'theme': return <ThemeTab />;
      case 'scheduling': return <SchedulingTab />;
      case 'systemSettings': return isSuperAdmin ? <SystemSettingsTab /> : null;
      case 'promptManagement': return isSuperAdmin ? <PromptManagementTab /> : null;
      case 'aiConsultant': return isSuperAdmin ? <AiConsultantSettingsTab /> : null;
      case 'backupRestore': return isSuperAdmin ? <BackupRestoreTab /> : null;
      case 'adminStats': return isAdmin ? <AdminStatsTab /> : null;
      case 'userManagement': return isAdmin ? <UserManagementTab /> : null;
      case 'adminLogs': return isAdmin ? <AdminLogsTab /> : null;
      case 'ipSecurity': return isAdmin ? <IpSecurityTab /> : null;
      default: return null;
    }
  };
  
  const getTabClassName = (tabName: Tab) => {
    return `text-left p-2 rounded-md transition text-sm w-full ${
      activeTab === tabName 
        ? 'bg-primary text-primary-foreground font-semibold shadow-md' 
        : 'text-secondary-foreground/80 hover:bg-secondary/50 hover:text-secondary-foreground'
    }`;
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <header className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">Settings & Admin Panel</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <aside className="w-64 border-r border-border p-4 overflow-y-auto bg-secondary text-secondary-foreground">
            <h3 className="text-xs font-semibold uppercase text-secondary-foreground/60 mb-2 px-2">User</h3>
            <nav className="flex flex-col space-y-1 mb-6">
                <button onClick={() => setActiveTab('user')} className={getTabClassName('user')}>General & Platforms</button>
                <button onClick={() => setActiveTab('theme')} className={getTabClassName('theme')}>Theme</button>
                <button onClick={() => setActiveTab('scheduling')} className={getTabClassName('scheduling')}>Scheduling</button>
            </nav>
            {isAdmin && (
              <>
                <h3 className="text-xs font-semibold uppercase text-secondary-foreground/60 mb-2 px-2">Admin Panel</h3>
                <nav className="flex flex-col space-y-1">
                    {isSuperAdmin && <button onClick={() => setActiveTab('systemSettings')} className={getTabClassName('systemSettings')}>System Settings</button>}
                    {isSuperAdmin && <button onClick={() => setActiveTab('promptManagement')} className={getTabClassName('promptManagement')}>Prompt Management</button>}
                    {isSuperAdmin && <button onClick={() => setActiveTab('aiConsultant')} className={getTabClassName('aiConsultant')}>AI Consultant</button>}
                    {isSuperAdmin && <button onClick={() => setActiveTab('backupRestore')} className={getTabClassName('backupRestore')}>Backup & Restore</button>}
                    <button onClick={() => setActiveTab('adminStats')} className={getTabClassName('adminStats')}>System Statistics</button>
                    <button onClick={() => setActiveTab('userManagement')} className={getTabClassName('userManagement')}>User Management</button>
                    <button onClick={() => setActiveTab('ipSecurity')} className={getTabClassName('ipSecurity')}>IP Security</button>
                    <button onClick={() => setActiveTab('adminLogs')} className={getTabClassName('adminLogs')}>Activity Log</button>
                </nav>
              </>
            )}
          </aside>

          <main className="flex-1 overflow-y-auto p-6 bg-background">
            {renderActiveTab()}
          </main>
        </div>
      </div>
    </div>
  );
};
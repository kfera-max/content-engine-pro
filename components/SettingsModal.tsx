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

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export type Tab = 
  'user' | 
  'scheduling' | 
  'systemSettings' | 
  'promptManagement' | 
  'aiConsultant' |
  'backupRestore' |
  'adminStats' | 
  'userManagement' | 
  'adminLogs';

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
      case 'scheduling': return <SchedulingTab />;
      case 'systemSettings': return isSuperAdmin ? <SystemSettingsTab /> : null;
      case 'promptManagement': return isSuperAdmin ? <PromptManagementTab /> : null;
      case 'aiConsultant': return isSuperAdmin ? <AiConsultantSettingsTab /> : null;
      case 'backupRestore': return isSuperAdmin ? <BackupRestoreTab /> : null;
      case 'adminStats': return isAdmin ? <AdminStatsTab /> : null;
      case 'userManagement': return isAdmin ? <UserManagementTab /> : null;
      case 'adminLogs': return isAdmin ? <AdminLogsTab /> : null;
      default: return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <header className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold">Settings & Admin Panel</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <aside className="w-64 border-r border-gray-700 p-4 overflow-y-auto">
            <h3 className="text-xs font-semibold uppercase text-gray-500 mb-2">User</h3>
            <nav className="flex flex-col space-y-1 mb-6">
                <button onClick={() => setActiveTab('user')} className={`text-left p-2 rounded-md transition text-sm ${activeTab === 'user' ? 'bg-blue-600 font-semibold' : 'hover:bg-gray-700'}`}>General & Platforms</button>
                <button onClick={() => setActiveTab('scheduling')} className={`text-left p-2 rounded-md transition text-sm ${activeTab === 'scheduling' ? 'bg-blue-600 font-semibold' : 'hover:bg-gray-700'}`}>Scheduling</button>
            </nav>
            {isAdmin && (
              <>
                <h3 className="text-xs font-semibold uppercase text-gray-500 mb-2">Admin Panel</h3>
                <nav className="flex flex-col space-y-1">
                    {isSuperAdmin && <button onClick={() => setActiveTab('systemSettings')} className={`text-left p-2 rounded-md transition text-sm ${activeTab === 'systemSettings' ? 'bg-yellow-600 font-semibold text-gray-900' : 'hover:bg-gray-700'}`}>System Settings</button>}
                    {isSuperAdmin && <button onClick={() => setActiveTab('promptManagement')} className={`text-left p-2 rounded-md transition text-sm ${activeTab === 'promptManagement' ? 'bg-yellow-600 font-semibold text-gray-900' : 'hover:bg-gray-700'}`}>Prompt Management</button>}
                    {isSuperAdmin && <button onClick={() => setActiveTab('aiConsultant')} className={`text-left p-2 rounded-md transition text-sm ${activeTab === 'aiConsultant' ? 'bg-yellow-600 font-semibold text-gray-900' : 'hover:bg-gray-700'}`}>AI Consultant</button>}
                    {isSuperAdmin && <button onClick={() => setActiveTab('backupRestore')} className={`text-left p-2 rounded-md transition text-sm ${activeTab === 'backupRestore' ? 'bg-yellow-600 font-semibold text-gray-900' : 'hover:bg-gray-700'}`}>Backup & Restore</button>}
                    <button onClick={() => setActiveTab('adminStats')} className={`text-left p-2 rounded-md transition text-sm ${activeTab === 'adminStats' ? 'bg-purple-600 font-semibold' : 'hover:bg-gray-700'}`}>System Statistics</button>
                    <button onClick={() => setActiveTab('userManagement')} className={`text-left p-2 rounded-md transition text-sm ${activeTab === 'userManagement' ? 'bg-purple-600 font-semibold' : 'hover:bg-gray-700'}`}>User Management</button>
                    <button onClick={() => setActiveTab('adminLogs')} className={`text-left p-2 rounded-md transition text-sm ${activeTab === 'adminLogs' ? 'bg-purple-600 font-semibold' : 'hover:bg-gray-700'}`}>Activity Log</button>
                </nav>
              </>
            )}
          </aside>

          <main className="flex-1 overflow-y-auto p-6">
            {renderActiveTab()}
          </main>
        </div>
      </div>
    </div>
  );
};
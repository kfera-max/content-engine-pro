import React, { useState, useEffect } from 'react';
import { CrownIcon } from './icons/CrownIcon';
import type { ActiveApp } from '../types';
import { UserTier } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';

interface CollapsibleSidebarProps {
  activeApp: ActiveApp;
  onAppChange: (app: ActiveApp) => void;
  onOpenSettings: () => void;
  onExpandedChange?: (expanded: boolean) => void;
}

export const CollapsibleSidebar: React.FC<CollapsibleSidebarProps> = ({ 
  activeApp, 
  onAppChange, 
  onOpenSettings,
  onExpandedChange 
}) => {
  const { currentUser, logout } = useAuth();
  const { systemConfig } = useSettings();
  const { permissions } = systemConfig;
  const [isExpanded, setIsExpanded] = useState(false);

  const handleToggle = () => {
    const newState = !isExpanded;
    setIsExpanded(newState);
    onExpandedChange?.(newState);
  };

  const isAdmin = currentUser?.tier === UserTier.ADMIN || currentUser?.tier === UserTier.SUPER_ADMIN;
  const tierColor = currentUser?.tier === UserTier.SUPER_ADMIN ? 'bg-yellow-600 text-yellow-900'
    : isAdmin ? 'bg-purple-600 text-purple-100'
    : 'bg-blue-600 text-blue-100';

  const allApps: { id: ActiveApp; name: string; icon: string; shortName: string }[] = [
    { id: 'home', name: 'Dashboard', icon: '🏠', shortName: 'Home' },
    { id: 'content-engine', name: 'Content Engine', icon: '✍️', shortName: 'Content' },
    { id: 'ai-consultant', name: 'AI Consultant', icon: '🤖', shortName: 'AI' },
    { id: 'product-manager', name: 'Product Manager', icon: '📦', shortName: 'Product' },
    { id: 'youtube-analyzer', name: 'Youtube Analyzer', icon: '📺', shortName: 'Youtube' },
    { id: 'viral-shorts-generator', name: 'Viral Shorts', icon: '🎬', shortName: 'Shorts' },
    { id: 'viral-marketing-shorts', name: 'Viral Marketing', icon: '📈', shortName: 'Marketing' },
    { id: 'api-monitoring', name: 'API Monitoring', icon: '🔍', shortName: 'API' },
  ];

  const permittedApps = currentUser 
    ? allApps.filter(app => app.id === 'home' || permissions[currentUser.tier]?.includes(app.id))
    : [];

  // Auto-collapse on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setIsExpanded(false);
      }
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleAppClick = (appId: ActiveApp) => {
    onAppChange(appId);
    // Auto-collapse on mobile after selection
    if (window.innerWidth < 768) {
      setIsExpanded(false);
    }
  };

  if (!currentUser) return null;

  return (
    <div
      className={`fixed left-0 top-0 h-full bg-brand.surface border-r border-gray-700/70 transition-all duration-300 z-40 flex flex-col ${
        isExpanded ? 'w-64' : 'w-16'
      }`}
      onMouseEnter={() => {
        if (window.innerWidth >= 1024) {
          setIsExpanded(true);
          onExpandedChange?.(true);
        }
      }}
      onMouseLeave={() => {
        if (window.innerWidth >= 1024) {
          setIsExpanded(false);
          onExpandedChange?.(false);
        }
      }}
    >
      {/* Toggle Button */}
      <button
        onClick={handleToggle}
        className="md:hidden absolute -right-3 top-20 bg-gray-700 hover:bg-gray-600 text-gray-400 hover:text-gray-100 rounded-full p-1.5 shadow-lg transition-all duration-200 z-50"
        aria-label="Toggle sidebar"
      >
        <svg className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Header */}
      <div className="h-16 flex items-center justify-center border-b border-gray-700/70">
        {isExpanded ? (
          <div className="flex items-center gap-2 px-4">
            <div className="w-8 h-8 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <span className="text-lg font-bold text-gray-100">AI Suite Pro</span>
          </div>
        ) : (
          <div className="w-10 h-10 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
        )}
      </div>

      {/* User Info */}
      <div className={`border-b border-gray-700/70 ${isExpanded ? 'p-4' : 'p-2'}`}>
        {isExpanded ? (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-lg">
                {currentUser.name?.charAt(0) || currentUser.email.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                {isAdmin && <CrownIcon className="h-4 w-4 text-yellow-400" />}
                <span className="text-sm font-semibold text-gray-100 truncate">
                  {currentUser.name || currentUser.email}
                </span>
              </div>
              <div className={`text-xs px-2 py-0.5 rounded-full inline-block mt-1 font-semibold ${tierColor}`}>
                {currentUser.tier}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="w-10 h-10 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-full flex items-center justify-center relative">
              <span className="text-white font-bold text-lg">
                {currentUser.name?.charAt(0) || currentUser.email.charAt(0).toUpperCase()}
              </span>
              {isAdmin && (
                <div className="absolute -top-1 -right-1">
                  <CrownIcon className="h-3 w-3 text-yellow-400" />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4">
        {permittedApps.map(app => (
          <button
            key={app.id}
            onClick={() => handleAppClick(app.id)}
            className={`w-full flex items-center gap-3 transition-colors relative group ${
              activeApp === app.id
                ? 'bg-brand.primary text-white'
                : 'text-gray-300 hover:bg-gray-700/70 hover:text-gray-100'
            } ${isExpanded ? 'px-4 py-3' : 'px-3 py-3 justify-center'}`}
            title={!isExpanded ? app.name : undefined}
          >
            <span className="text-xl emoji">{app.icon}</span>
            {isExpanded ? (
              <span className="font-medium">{app.name}</span>
            ) : (
              <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-sm rounded-md opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                {app.name}
              </div>
            )}
            {activeApp === app.id && (
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-300" />
            )}
          </button>
        ))}
      </nav>

      {/* Bottom Actions */}
      <div className="border-t border-gray-700/70 p-2">
        <button
          onClick={onOpenSettings}
          className={`w-full flex items-center gap-3 text-gray-400 hover:bg-gray-700 hover:text-gray-100 rounded-lg transition-colors group ${
            isExpanded ? 'px-3 py-2' : 'p-2 justify-center'
          }`}
          title={!isExpanded ? 'Settings' : undefined}
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {isExpanded && <span className="font-medium">Settings</span>}
          {!isExpanded && (
            <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-sm rounded-md opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
              Settings
            </div>
          )}
        </button>
        <button
          onClick={logout}
          className={`w-full flex items-center gap-3 text-gray-400 hover:bg-gray-700 hover:text-gray-100 rounded-lg transition-colors group ${
            isExpanded ? 'px-3 py-2' : 'p-2 justify-center'
          }`}
          title={!isExpanded ? 'Logout' : undefined}
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          {isExpanded && <span className="font-medium">Logout</span>}
          {!isExpanded && (
            <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-sm rounded-md opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
              Logout
            </div>
          )}
        </button>
      </div>
    </div>
  );
};
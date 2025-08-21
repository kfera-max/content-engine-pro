import React, { useState } from 'react';
import { SettingsIcon } from './icons/SettingsIcon';
import { LogoutIcon } from './icons/LogoutIcon';
import { CrownIcon } from './icons/CrownIcon';
import type { ActiveApp } from '../types';
import { UserTier } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';

interface HeaderProps {
  onOpenSettings: () => void;
  activeApp: ActiveApp;
  onAppChange: (app: ActiveApp) => void;
}

const AppButton: React.FC<{
  isActive: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ isActive, onClick, children }) => (
  <button
    onClick={onClick}
    className={`px-3 py-2 text-xs sm:px-4 sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-blue-600 text-white shadow-lg'
        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
    }`}
  >
    {children}
  </button>
);

const MobileAppButton: React.FC<{
  isActive: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ isActive, onClick, children }) => (
  <button
    onClick={onClick}
    className={`block w-full text-left px-3 py-2 rounded-md text-base font-medium ${
      isActive
        ? 'bg-blue-600 text-white'
        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
    }`}
  >
    {children}
  </button>
);


export const Header: React.FC<HeaderProps> = ({ onOpenSettings, activeApp, onAppChange }) => {
  const { currentUser, logout } = useAuth();
  const { systemConfig } = useSettings();
  const { appLogoUrl, permissions } = systemConfig;
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (!currentUser) return null;

  const isAdmin = currentUser.tier === UserTier.ADMIN || currentUser.tier === UserTier.SUPER_ADMIN;
  const tierColor = currentUser.tier === UserTier.SUPER_ADMIN ? 'bg-yellow-600 text-yellow-900'
    : isAdmin ? 'bg-purple-600 text-purple-100'
    : 'bg-blue-600 text-blue-100';
    
  const allApps: { id: ActiveApp; name: string }[] = [
    { id: 'content-engine', name: 'Content Engine' },
    { id: 'ai-consultant', name: 'AI Consultant' },
    { id: 'product-manager', name: 'Product Manager' },
    { id: 'youtube-analyzer', name: 'Youtube Analyzer' },
    { id: 'viral-shorts-generator', name: 'Viral Shorts' },
    { id: 'viral-marketing-shorts', name: 'Viral Marketing' },
    { id: 'api-monitoring', name: 'API Monitoring' },
  ];

  const permittedApps = allApps.filter(app => permissions[currentUser.tier]?.includes(app.id));

  const NavButtons = () => (
    <>
      {permittedApps.map(app => (
        <AppButton key={app.id} isActive={activeApp === app.id} onClick={() => onAppChange(app.id)}>
          {app.name}
        </AppButton>
      ))}
    </>
  );

  const [isTop, setIsTop] = useState(true);
  React.useEffect(() => {
    const onScroll = () => setIsTop(window.scrollY < 8);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`${isTop ? 'bg-transparent' : 'bg-brand-bg/85'} backdrop-blur-sm border-b border-gray-700/60 sticky top-0 z-20 transition-colors`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <button onClick={() => onAppChange('home')} className="flex items-center space-x-3 group">
            {appLogoUrl ? (
              <img src={appLogoUrl} alt="App Logo" className="h-8 w-auto rounded-md" />
            ) : (
              <div className="w-8 h-8 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
            )}
            <h1 className="text-xl font-bold text-gray-100 tracking-tight group-hover:text-blue-300 transition-colors">AI Suite Pro</h1>
          </button>
          
          {/* 중앙 네비는 xl 이상에서만 노출해 겹침 인상 완화 */}
          <div className="hidden xl:flex items-center space-x-2 absolute left-1/2 -translate-x-1/2">
             <NavButtons />
          </div>

          <div className="flex items-center space-x-2 sm:space-x-4">
             <div className="text-sm text-right hidden sm:block">
                <div className="font-semibold text-white truncate flex items-center gap-2">
                  {(currentUser.tier === UserTier.ADMIN || currentUser.tier === UserTier.SUPER_ADMIN) && <CrownIcon className="h-4 w-4 text-yellow-400" />}
                  {currentUser.name || currentUser.email}
                </div>
                <div className={`text-xs px-2 py-0.5 rounded-full inline-block mt-1 font-semibold ${tierColor}`}>{currentUser.tier}</div>
            </div>
            <button 
              onClick={onOpenSettings}
              className="p-2 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
              aria-label="Open settings"
            >
              <SettingsIcon className="h-6 w-6" />
            </button>
            <button 
              onClick={logout}
              className="p-2 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
              aria-label="Logout"
            >
              <LogoutIcon className="h-6 w-6" />
            </button>
            <div className="lg:hidden">
                <button
                    onClick={() => setIsMobileMenuOpen(prev => !prev)}
                    className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700"
                    aria-controls="mobile-menu"
                    aria-expanded={isMobileMenuOpen}
                >
                    <span className="sr-only">Open main menu</span>
                    {isMobileMenuOpen ? (
                    <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    ) : (
                    <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
                    </svg>
                    )}
                </button>
            </div>
          </div>
        </div>
      </div>
        {/* Mobile Menu Dropdown */}
        {isMobileMenuOpen && (
            <div className="lg:hidden" id="mobile-menu">
                <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
                    {permittedApps.map(app => (
                        <MobileAppButton
                            key={app.id}
                            isActive={activeApp === app.id}
                            onClick={() => {
                                onAppChange(app.id);
                                setIsMobileMenuOpen(false);
                            }}
                        >
                            {app.name}
                        </MobileAppButton>
                    ))}
                </div>
            </div>
        )}
    </header>
  );
};
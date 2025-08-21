import React from 'react';
import type { ActiveApp, User } from '../types';
import { UserTier } from '../types';
import { useSettings } from '../contexts/SettingsContext';
import { HomeIcon } from './icons/HomeIcon';
import { DocumentTextIcon } from './icons/DocumentTextIcon';
import { ChatBubbleIcon } from './icons/ChatBubbleIcon';
import { YoutubeIcon } from './icons/YoutubeIcon';
import { ChartBarIcon } from './icons/ChartBarIcon';
import { MegaphoneIcon } from './icons/MegaphoneIcon';
import { FilmIcon } from './icons/FilmIcon';
import { ClipboardListIcon } from './icons/ClipboardListIcon';
import { SettingsIcon } from './icons/SettingsIcon';
import { LogoutIcon } from './icons/LogoutIcon';
import { CrownIcon } from './icons/CrownIcon';
import { UserCircleIcon } from './icons/UserCircleIcon';

interface SidebarProps {
  currentUser: User;
  activeApp: ActiveApp;
  onAppChange: (app: ActiveApp) => void;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

const appIcons: Record<ActiveApp, React.ReactNode> = {
  'home': <HomeIcon className="h-6 w-6" />,
  'content-engine': <DocumentTextIcon className="h-6 w-6" />,
  'ai-consultant': <ChatBubbleIcon className="h-6 w-6" />,
  'product-manager': <ClipboardListIcon className="h-6 w-6" />,
  'youtube-analyzer': <YoutubeIcon className="h-6 w-6" />,
  'viral-shorts-generator': <FilmIcon className="h-6 w-6" />,
  'viral-marketing-shorts': <MegaphoneIcon className="h-6 w-6" />,
  'api-monitoring': <ChartBarIcon className="h-6 w-6" />,
};

const allApps: { id: ActiveApp; name: string }[] = [
  { id: 'home', name: 'Home' },
  { id: 'content-engine', name: 'Content Engine' },
  { id: 'ai-consultant', name: 'AI Consultant' },
  { id: 'product-manager', name: 'Product Manager' },
  { id: 'youtube-analyzer', name: 'Youtube Analyzer' },
  { id: 'viral-shorts-generator', name: 'Viral Shorts' },
  { id: 'viral-marketing-shorts', name: 'Viral Marketing' },
  { id: 'api-monitoring', name: 'API Monitoring' },
];

const NavItem: React.FC<{
  app: { id: ActiveApp; name: string };
  isActive: boolean;
  isCollapsed: boolean;
  onClick: () => void;
}> = ({ app, isActive, isCollapsed, onClick }) => (
  <li>
    <button
      onClick={onClick}
      className={`flex items-center w-full p-3 rounded-lg text-sm font-semibold transition-colors duration-200 ${
        isActive
          ? 'bg-primary text-primary-foreground shadow-lg'
          : 'text-card-foreground/80 hover:bg-muted hover:text-card-foreground'
      }`}
    >
      <span className="shrink-0">{appIcons[app.id]}</span>
      <span
        className={`ml-4 transition-opacity duration-200 whitespace-nowrap ${
          isCollapsed ? 'lg:opacity-0 lg:invisible' : 'lg:opacity-100 lg:visible'
        }`}
      >
        {app.name}
      </span>
    </button>
  </li>
);

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeApp,
  onAppChange,
  isCollapsed,
  isMobileOpen,
  setMobileOpen,
  onOpenSettings,
  onLogout
}) => {
  const { systemConfig } = useSettings();
  const { appLogoUrl, permissions } = systemConfig;

  const permittedApps = allApps.filter(app => 
      app.id === 'home' || permissions[currentUser.tier]?.includes(app.id)
  );
  
  const handleAppChange = (appId: ActiveApp) => {
      onAppChange(appId);
      setMobileOpen(false); // Close mobile menu on navigation
  }

  const isAdmin = currentUser.tier === UserTier.ADMIN || currentUser.tier === UserTier.SUPER_ADMIN;
  const tierColor = currentUser.tier === UserTier.SUPER_ADMIN ? 'bg-yellow-600 text-yellow-900'
    : isAdmin ? 'bg-purple-600 text-purple-100'
    : 'bg-primary text-primary-foreground';

  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={`fixed inset-0 bg-black/60 z-30 lg:hidden transition-opacity duration-300 ${
          isMobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setMobileOpen(false)}
      />

      <aside
        className={`fixed top-0 left-0 h-full bg-card border-r border-border z-40 flex flex-col transition-all duration-300 ease-in-out ${
          isCollapsed ? 'w-20' : 'w-64'
        } ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        {/* Header */}
        <div
          className={`flex items-center h-16 shrink-0 border-b border-border px-4 transition-all duration-300 overflow-hidden ${
            isCollapsed ? 'justify-center' : ''
          }`}
        >
          {appLogoUrl ? <img src={appLogoUrl} alt="Logo" className="h-8 w-auto shrink-0" /> : <div className="h-8 w-8 bg-primary rounded-md shrink-0" />}
          {!isCollapsed && (
            <span className="ml-3 text-lg font-bold whitespace-nowrap text-card-foreground">AI Suite Pro</span>
          )}
        </div>
        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-2 overflow-y-auto">
          <ul>
            {permittedApps.map(app => (
              <NavItem
                key={app.id}
                app={app}
                isActive={activeApp === app.id}
                isCollapsed={isCollapsed}
                onClick={() => handleAppChange(app.id)}
              />
            ))}
          </ul>
        </nav>
        {/* Footer with User Info */}
        <div className="px-3 py-4 border-t border-border shrink-0">
          <div className={`p-2 rounded-lg bg-muted/40 transition-all duration-300 ${isCollapsed ? 'w-14 h-14' : 'h-auto'}`}>
              <div className="flex items-center">
                  <UserCircleIcon className={`h-10 w-10 text-card-foreground/80 shrink-0 transition-all duration-300 ${isCollapsed ? '' : 'h-8 w-8'}`} />
                  <div className={`ml-2 overflow-hidden transition-opacity duration-200 ${isCollapsed ? 'opacity-0 invisible' : 'opacity-100 visible'}`}>
                      <div className="font-semibold text-sm text-card-foreground truncate flex items-center gap-1">
                          {isAdmin && <CrownIcon className="h-4 w-4 text-yellow-400 shrink-0" />}
                          {currentUser.name || currentUser.email}
                      </div>
                      <div className={`text-xs px-1.5 py-0.5 rounded-full inline-block mt-1 font-semibold ${tierColor}`}>{currentUser.tier}</div>
                  </div>
              </div>
          </div>

          <div className="mt-2 space-y-1">
            <button
              onClick={onOpenSettings}
              className={`flex items-center w-full p-3 rounded-lg text-sm font-semibold transition-colors duration-200 text-card-foreground/80 hover:bg-muted hover:text-card-foreground ${isCollapsed ? 'justify-center' : ''}`}
              aria-label="Settings"
            >
              <span className="shrink-0"><SettingsIcon className="h-6 w-6"/></span>
              <span className={`ml-4 transition-opacity duration-200 whitespace-nowrap ${ isCollapsed ? 'lg:opacity-0 lg:invisible' : 'lg:opacity-100 lg:visible' }`}>Settings</span>
            </button>
            <button
              onClick={onLogout}
              className={`flex items-center w-full p-3 rounded-lg text-sm font-semibold transition-colors duration-200 text-card-foreground/80 hover:bg-muted hover:text-card-foreground ${isCollapsed ? 'justify-center' : ''}`}
              aria-label="Logout"
            >
              <span className="shrink-0"><LogoutIcon className="h-6 w-6"/></span>
              <span className={`ml-4 transition-opacity duration-200 whitespace-nowrap ${ isCollapsed ? 'lg:opacity-0 lg:invisible' : 'lg:opacity-100 lg:visible'}`}>Logout</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
import React from 'react';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import { ChevronRightIcon } from './icons/ChevronRightIcon';
import { ThemeSelector } from './ThemeSelector';

interface HeaderProps {
  onToggleMobileSidebar: () => void;
  isSidebarCollapsed: boolean;
  onToggleSidebarCollapse: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMobileSidebar, isSidebarCollapsed, onToggleSidebarCollapse }) => {
  return (
    <header className="bg-card/80 backdrop-blur-sm border-b border-border h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0">
        <div className="flex items-center gap-4">
            {/* Mobile Sidebar Toggle */}
            <button
              onClick={onToggleMobileSidebar}
              className="lg:hidden p-2 rounded-full text-card-foreground/80 hover:bg-muted hover:text-card-foreground transition-colors"
              aria-label="Open sidebar"
            >
              <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
              </svg>
            </button>

             {/* Desktop Sidebar Toggle */}
            <button
                onClick={onToggleSidebarCollapse}
                className="hidden lg:block p-2 rounded-full text-card-foreground/80 hover:bg-muted hover:text-card-foreground transition-colors"
                aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
                {isSidebarCollapsed ? <ChevronRightIcon className="h-6 w-6" /> : <ChevronLeftIcon className="h-6 w-6" />}
            </button>
        </div>
        
        {/* Theme Selector */}
        <div className="flex items-center">
            <ThemeSelector />
        </div>
    </header>
  );
};
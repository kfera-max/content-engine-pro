import React from 'react';
import { ChatIcon, UsersIcon, DocumentTextIcon, CogIcon } from '../constants';

interface SidebarNavProps {
    t: (key: string) => string;
}

const NavItem: React.FC<{ icon: React.ReactNode; label: string; active?: boolean; }> = ({ icon, label, active = false }) => (
    <button
        className={`w-full flex flex-col items-center p-3 rounded-lg transition-colors duration-200 ${
            active ? 'bg-teal-600/50 text-white' : 'text-gray-400 hover:bg-gray-700 hover:text-gray-200'
        }`}
        aria-label={label}
        title={label}
    >
        {icon}
        <span className="text-xs mt-1">{label}</span>
    </button>
);

const SidebarNav: React.FC<SidebarNavProps> = ({ t }) => {
    return (
        <nav className="w-24 bg-gray-800 border-r border-gray-700 p-3 flex flex-col items-center space-y-4">
            <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-lg mb-4"></div>
            <NavItem icon={<ChatIcon className="h-6 w-6" />} label={t('nav_chat')} active />
            <NavItem icon={<UsersIcon className="h-6 w-6" />} label={t('nav_customers')} />
            <NavItem icon={<DocumentTextIcon className="h-6 w-6" />} label={t('nav_templates')} />
            <div className="flex-grow"></div>
            <NavItem icon={<CogIcon className="h-6 w-6" />} label={t('nav_settings')} />
        </nav>
    );
};

export default SidebarNav;

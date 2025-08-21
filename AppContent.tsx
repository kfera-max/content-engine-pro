import React, { useState, useEffect } from 'react';
import { CollapsibleSidebar } from './components/CollapsibleSidebar';
import { SettingsModal } from './components/SettingsModal';
import { LoginScreen } from './components/LoginScreen';
import DashboardHome from './modules/DashboardHome/DashboardHome';
import ContentEngine from './modules/ContentEngine/ContentEngine';
import { ContentModal } from './modules/ContentEngine/ContentModal';
import AiConsultantEnhanced from './modules/AiConsultant/AiConsultantEnhanced';
import YoutubeAnalyzer from './modules/YoutubeAnalyzer/YoutubeAnalyzer';
import ApiMonitoring from './modules/ApiMonitoring/ApiMonitoring';
import ViralMarketingShorts from './modules/ViralMarketingShorts/ViralMarketingShorts';
import ViralShortsGenerator from './modules/ViralShortsGenerator/ViralShortsGenerator';
import ProductManager from './modules/ProductManager/ProductManager';
import type { ActiveApp } from './types';
import { useAuth } from './contexts/AuthContext';
import { useContentEngine } from './contexts/ContentEngineContext';
import { useSettings } from './contexts/SettingsContext';
import { useBackup } from './hooks/useBackup';
import Footer from './components/Footer';

const AppContent: React.FC = () => {
  const { currentUser } = useAuth();
  const { systemConfig } = useSettings();
  const { selectedContent, handleCloseModal } = useContentEngine();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeApp, setActiveApp] = useState<ActiveApp>('home');
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const { createBackup } = useBackup();

  // Login Effect: Ensure the app always starts at the home dashboard upon login.
  useEffect(() => {
    if (currentUser) {
      setActiveApp('home');
    }
  }, [currentUser]);

  // Route Protection Effect
  useEffect(() => {
    if (currentUser && activeApp !== 'home') {
      const userPermissions = systemConfig.permissions[currentUser.tier] || [];
      if (!userPermissions.includes(activeApp)) {
        console.warn(`Redirecting: User tier '${currentUser.tier}' does not have permission for module '${activeApp}'.`);
        setActiveApp('home');
      }
    }
  }, [activeApp, currentUser, systemConfig.permissions]);
  
  // Automatic Daily Backup Effect
  useEffect(() => {
    if (currentUser) {
        const backupInterval = setInterval(() => {
            console.log("Running scheduled daily auto-backup...");
            createBackup(true); // isAuto = true, no memo
        }, 1000 * 60 * 60 * 24); // 24 hours

        return () => clearInterval(backupInterval);
    }
  }, [currentUser, createBackup]);


  const renderActiveApp = () => {
    switch(activeApp) {
      case 'home':
        return <DashboardHome onNavigate={setActiveApp} />;
      case 'content-engine':
        return <ContentEngine />;
      case 'ai-consultant':
        return <AiConsultantEnhanced />;
      case 'youtube-analyzer':
        return <YoutubeAnalyzer />;
      case 'api-monitoring':
        return <ApiMonitoring />;
      case 'viral-marketing-shorts':
        return <ViralMarketingShorts />;
      case 'viral-shorts-generator':
        return <ViralShortsGenerator />;
      case 'product-manager':
        return <ProductManager />;
      default:
        return <DashboardHome onNavigate={setActiveApp} />;
    }
  }

  if (!currentUser) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100">
      {/* Skip link for accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      
      <CollapsibleSidebar 
        activeApp={activeApp}
        onAppChange={setActiveApp}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onExpandedChange={(expanded) => setIsSidebarExpanded(expanded)}
      />
      <main 
        id="main-content"
        className={`transition-all duration-300 p-4 sm:p-6 lg:p-8 ${
          isSidebarExpanded ? 'ml-64' : 'ml-16'
        }`}
        role="main"
        tabIndex={-1}
      >
        {renderActiveApp()}
      </main>
      {activeApp === 'content-engine' && selectedContent && (
        <ContentModal
          contentItem={selectedContent}
          onClose={handleCloseModal}
        />
      )}
      {isSettingsOpen && (
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
      <Footer />
    </div>
  );
};

export default AppContent;
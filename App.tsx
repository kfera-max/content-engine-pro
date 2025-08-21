import React from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { LogProvider } from './contexts/LogContext';
import { ContentEngineProvider } from './contexts/ContentEngineContext';
import AppContent from './AppContent';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <SettingsProvider>
        <LogProvider>
          <ContentEngineProvider>
            <AppContent />
          </ContentEngineProvider>
        </LogProvider>
      </SettingsProvider>
    </AuthProvider>
  );
};

export default App;

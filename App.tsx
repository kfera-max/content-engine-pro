import React from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { LogProvider } from './contexts/LogContext';
import { ContentEngineProvider } from './contexts/ContentEngineContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import AppContent from './AppContent';

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SettingsProvider>
          <LogProvider>
            <ContentEngineProvider>
              <AppContent />
            </ContentEngineProvider>
          </LogProvider>
        </SettingsProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;

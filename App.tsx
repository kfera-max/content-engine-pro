import React from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { LogProvider } from './contexts/LogContext';
import { ContentEngineProvider } from './contexts/ContentEngineContext';
import { ThemeProvider } from './contexts/ThemeContext';
import AppContent from './AppContent';

const App: React.FC = () => {
  console.log('App component rendering...');
  
  return (
    <ThemeProvider>
      <AuthProvider>
        <SettingsProvider>
          <LogProvider>
            <ContentEngineProvider>
              <AppContent />
            </ContentEngineProvider>
          </LogProvider>
        </SettingsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
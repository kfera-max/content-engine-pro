import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { logService } from '../services/logService';
import { LogEntry } from '../types';

interface LogContextType {
  logs: LogEntry[];
}

const LogContext = createContext<LogContextType | undefined>(undefined);

export const LogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [logs, setLogs] = useState<LogEntry[]>(logService.getLogs());

  const refreshLogs = useCallback(() => {
    setLogs([...logService.getLogs()]);
  }, []);
  
  // Subscribe to log updates to ensure UI is always in sync
  useEffect(() => {
    const unsubscribe = logService.subscribe(refreshLogs);
    return () => unsubscribe(); // Cleanup on unmount
  }, [refreshLogs]);

  return (
    <LogContext.Provider value={{ logs }}>
      {children}
    </LogContext.Provider>
  );
};

export const useLogs = (): LogContextType => {
  const context = useContext(LogContext);
  if (context === undefined) {
    throw new Error('useLogs must be used within a LogProvider');
  }
  return context;
};

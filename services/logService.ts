import { LogEntry, LogLevel, SystemConfig } from '../types';
import { logToNotion } from './notionService';

class LogService {
  private logs: LogEntry[] = [];
  private nextId = 1;
  private readonly MAX_LOGS = 200;
  private systemConfig: SystemConfig | null = null;
  private subscribers: (() => void)[] = [];

  public subscribe(callback: () => void): () => void {
    this.subscribers.push(callback);
    // Return an unsubscribe function
    return () => {
      this.subscribers = this.subscribers.filter(sub => sub !== callback);
    };
  }

  private notifySubscribers() {
    this.subscribers.forEach(sub => sub());
  }

  public configure(config: SystemConfig | null) {
    this.systemConfig = config;
  }

  public log(level: LogLevel, message: string, context?: { userId?: string }) {
    const newEntry: LogEntry = {
      id: this.nextId++,
      timestamp: new Date().toISOString(),
      level,
      message,
      userId: context?.userId,
    };
    
    // Prepend for chronological order and trim old logs
    this.logs.unshift(newEntry);
    if (this.logs.length > this.MAX_LOGS) {
        this.logs.pop();
    }

    // Also log to console for real-time debugging
    const consoleMethod = {
        [LogLevel.INFO]: console.log,
        [LogLevel.WARN]: console.warn,
        [LogLevel.ERROR]: console.error
    }[level];
    
    consoleMethod(`[CEP Log - ${level}] (User: ${context?.userId || 'System'}) ${message}`);
    
    // Send log to Notion if configured
    if (this.systemConfig) {
      logToNotion(newEntry, this.systemConfig);
    }

    // Notify all subscribers that the logs have changed.
    this.notifySubscribers();
  }

  public getLogs(): LogEntry[] {
    return [...this.logs];
  }
}

// Singleton instance
export const logService = new LogService();
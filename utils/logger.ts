/**
 * Production-safe logging utility
 * Only logs to console in development mode
 */

const isDevelopment = import.meta.env.DEV || process.env.NODE_ENV === 'development';

export const logger = {
  log: (...args: any[]) => {
    if (isDevelopment) {
      console.log(...args);
    }
  },
  
  warn: (...args: any[]) => {
    if (isDevelopment) {
      console.warn(...args);
    }
  },
  
  error: (...args: any[]) => {
    // Always log errors, but in production, you might want to send to error tracking service
    if (isDevelopment) {
      console.error(...args);
    } else {
      // In production, you could send to error tracking service like Sentry
      // Example: Sentry.captureException(args[0]);
      console.error(...args); // Keep for now until error tracking is set up
    }
  },
  
  debug: (...args: any[]) => {
    if (isDevelopment) {
      console.debug(...args);
    }
  },
  
  table: (data: any) => {
    if (isDevelopment) {
      console.table(data);
    }
  },
  
  time: (label: string) => {
    if (isDevelopment) {
      console.time(label);
    }
  },
  
  timeEnd: (label: string) => {
    if (isDevelopment) {
      console.timeEnd(label);
    }
  }
};

// Export a function to check if we're in development
export const isDevMode = () => isDevelopment;
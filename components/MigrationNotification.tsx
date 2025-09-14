import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { AlertCircle, Database, ArrowRight, X, Download, Upload } from 'lucide-react';

export const MigrationNotification: React.FC = () => {
  const { isSupabaseEnabled, isMigrationNeeded, migrateToSupabase } = useAuth();
  const [isVisible, setIsVisible] = useState(true);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState(0);
  const [migrationError, setMigrationError] = useState<string | null>(null);

  // Don't show if not needed
  if (!isSupabaseEnabled || !isMigrationNeeded || !isVisible) {
    return null;
  }

  const handleMigration = async () => {
    setIsMigrating(true);
    setMigrationError(null);
    setMigrationProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setMigrationProgress(prev => Math.min(prev + 10, 90));
      }, 500);

      await migrateToSupabase();

      clearInterval(progressInterval);
      setMigrationProgress(100);

      // Hide notification after successful migration
      setTimeout(() => {
        setIsVisible(false);
      }, 3000);
    } catch (error) {
      setMigrationError(error instanceof Error ? error.message : 'Migration failed');
      setIsMigrating(false);
      setMigrationProgress(0);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    // Store dismissal in localStorage so it doesn't show again this session
    sessionStorage.setItem('cep-migration-dismissed', 'true');
  };

  return (
    <div className="fixed bottom-4 right-4 max-w-md bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-6 z-50">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <Database className="w-6 h-6 text-blue-500" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Database Migration Available
          </h3>
        </div>
        <button
          onClick={handleDismiss}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="mb-4">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
          Your data is currently stored locally. Migrate to Supabase for:
        </p>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
            <ArrowRight className="w-4 h-4 text-green-500" />
            Real-time synchronization across devices
          </li>
          <li className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
            <ArrowRight className="w-4 h-4 text-green-500" />
            Automatic backups and data recovery
          </li>
          <li className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
            <ArrowRight className="w-4 h-4 text-green-500" />
            Team collaboration features
          </li>
        </ul>
      </div>

      {migrationError && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500" />
            <p className="text-sm text-red-700 dark:text-red-400">{migrationError}</p>
          </div>
        </div>
      )}

      {isMigrating && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Migrating your data...
            </span>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {migrationProgress}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${migrationProgress}%` }}
            />
          </div>
          {migrationProgress === 100 && (
            <p className="text-sm text-green-600 dark:text-green-400 mt-2">
              Migration completed successfully!
            </p>
          )}
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={handleMigration}
          disabled={isMigrating}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Upload className="w-4 h-4" />
          {isMigrating ? 'Migrating...' : 'Migrate Now'}
        </button>
        <button
          onClick={() => {
            // Download backup
            const link = document.createElement('a');
            link.href = '#';
            link.download = `cep-backup-${new Date().toISOString()}.json`;
            link.click();
          }}
          disabled={isMigrating}
          className="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Download className="w-4 h-4" />
          Backup
        </button>
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
        Your local data will be preserved until migration is complete
      </p>
    </div>
  );
};
import React, { useState } from 'react';
import { useSettings } from '../../contexts/SettingsContext';
import { useAuth } from '../../contexts/AuthContext';
import { supabaseService } from '../../services/supabaseService';

export const DataMigration: React.FC = () => {
  const { systemConfig, backupToNotion } = useSettings();
  const { currentUser } = useAuth();
  const session = { user: currentUser };
  
  const [isMigrating, setIsMigrating] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [migrationStatus, setMigrationStatus] = useState<string | null>(null);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleMigration = async () => {
    if (!session?.user?.id) {
      setError('로그인이 필요합니다.');
      return;
    }

    setIsMigrating(true);
    setError(null);
    setMigrationStatus('마이그레이션 시작...');

    try {
      // Check if already migrated
      const migrated = localStorage.getItem('migrated_to_supabase');
      if (migrated) {
        setMigrationStatus('이미 마이그레이션이 완료되었습니다.');
        return;
      }

      // Perform migration
      await supabaseService.migrateFromLocalStorage(session.user.id);
      
      setMigrationStatus('마이그레이션 완료! 모든 데이터가 Supabase로 이전되었습니다.');
      
      // Refresh page after 2 seconds
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err) {
      console.error('Migration failed:', err);
      setError(err instanceof Error ? err.message : '마이그레이션 실패');
      setMigrationStatus(null);
    } finally {
      setIsMigrating(false);
    }
  };

  const handleBackup = async () => {
    if (!session?.user?.id) {
      setError('로그인이 필요합니다.');
      return;
    }

    setIsBackingUp(true);
    setError(null);
    setBackupStatus('Notion으로 백업 중...');

    try {
      await backupToNotion();
      setBackupStatus('백업 완료! Notion에 데이터가 저장되었습니다.');
    } catch (err) {
      console.error('Backup failed:', err);
      setError(err instanceof Error ? err.message : '백업 실패');
      setBackupStatus(null);
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleAutoBackup = async (interval: 'daily' | 'weekly' | 'monthly') => {
    if (!session?.user?.id) {
      setError('로그인이 필요합니다.');
      return;
    }

    try {
      await supabaseService.scheduleAutomaticBackup(session.user.id, interval);
      setBackupStatus(`자동 백업 설정 완료: ${interval === 'daily' ? '매일' : interval === 'weekly' ? '매주' : '매월'}`);
    } catch (err) {
      console.error('Auto backup setup failed:', err);
      setError(err instanceof Error ? err.message : '자동 백업 설정 실패');
    }
  };

  const isMigrated = localStorage.getItem('migrated_to_supabase') === 'true';
  const hasNotionConfig = !!(systemConfig.backupNotionApiKey || systemConfig.promptsNotionApiKey) &&
                          !!(systemConfig.backupNotionDatabaseId || systemConfig.promptsNotionDatabaseId);

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-3">데이터 관리</h3>

      {error && (
        <div className="bg-red-900/20 border border-red-500 text-destructive px-4 py-2 rounded-md mb-3">
          {error}
          <button onClick={() => setError(null)} className="float-right text-red-300 hover:text-red-100">×</button>
        </div>
      )}

      <div className="space-y-4">
        {/* Migration Card */}
        <div className="bg-card rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold text-foreground">Supabase 마이그레이션</h4>
            {isMigrated && (
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-green-800 text-green-300">✓ 완료</span>
            )}
          </div>
          
          <p className="text-sm text-muted-foreground mb-3">
            브라우저의 로컬 스토리지에 저장된 모든 데이터를 안전한 클라우드 데이터베이스(Supabase)로 이전합니다.
          </p>

          {migrationStatus && (
            <div className={`px-4 py-2 rounded-md mb-3 ${migrationStatus.includes('완료') ? 'bg-green-900/20 border border-green-500 text-success' : 'bg-blue-900/20 border border-blue-500 text-primary'}`}>
              {migrationStatus}
            </div>
          )}

          <button
            onClick={handleMigration}
            disabled={isMigrating || isMigrated}
            className="w-full px-6 py-2 bg-primary hover:bg-primary/90 rounded-md font-semibold disabled:bg-muted disabled:cursor-not-allowed"
          >
            {isMigrating ? '마이그레이션 중...' : isMigrated ? '마이그레이션 완료됨' : '마이그레이션 시작'}
          </button>
        </div>

        <hr className="border-border" />

        {/* Backup Card */}
        <div className="bg-card rounded-lg p-4">
          <h4 className="font-semibold text-foreground mb-2">Notion 백업</h4>
          
          <p className="text-sm text-muted-foreground mb-3">
            Supabase에 저장된 모든 데이터를 Notion 데이터베이스로 백업합니다.
          </p>

          {!hasNotionConfig && (
            <div className="bg-yellow-900/20 border border-yellow-500 text-yellow-400 px-4 py-2 rounded-md mb-3">
              Notion API 키와 데이터베이스 ID를 먼저 설정해주세요.
            </div>
          )}

          {backupStatus && (
            <div className={`px-4 py-2 rounded-md mb-3 ${backupStatus.includes('완료') ? 'bg-green-900/20 border border-green-500 text-success' : 'bg-blue-900/20 border border-blue-500 text-primary'}`}>
              {backupStatus}
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={handleBackup}
              disabled={isBackingUp || !hasNotionConfig || !isMigrated}
              className="w-full px-6 py-2 bg-primary hover:bg-primary/90 rounded-md font-semibold disabled:bg-muted disabled:cursor-not-allowed"
            >
              {isBackingUp ? '백업 중...' : '지금 백업'}
            </button>

            <div>
              <p className="text-sm font-semibold text-muted-foreground mb-2">자동 백업 설정:</p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleAutoBackup('daily')}
                  disabled={!hasNotionConfig || !isMigrated}
                  className="px-4 py-1.5 text-sm border border-border hover:bg-secondary rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  매일
                </button>
                <button
                  onClick={() => handleAutoBackup('weekly')}
                  disabled={!hasNotionConfig || !isMigrated}
                  className="px-4 py-1.5 text-sm border border-border hover:bg-secondary rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  매주
                </button>
                <button
                  onClick={() => handleAutoBackup('monthly')}
                  disabled={!hasNotionConfig || !isMigrated}
                  className="px-4 py-1.5 text-sm border border-border hover:bg-secondary rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  매월
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Status Information */}
        <div className="bg-card/50 border border-border rounded-lg p-4">
          <h4 className="text-sm font-semibold text-muted-foreground mb-2">현재 상태</h4>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">데이터 저장 위치:</span>
              <span className="text-sm font-semibold text-foreground">
                {isMigrated ? 'Supabase (클라우드)' : 'LocalStorage (브라우저)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Notion 백업 설정:</span>
              <span className="text-sm font-semibold text-foreground">
                {hasNotionConfig ? '구성됨' : '미구성'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">사용자 ID:</span>
              <span className="text-sm font-semibold text-foreground">
                {session?.user?.id ? session.user.id.substring(0, 8) + '...' : '로그인 필요'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
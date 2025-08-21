import { useState, useCallback } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { useAuth } from '../contexts/AuthContext';
import { useContentEngine } from '../contexts/ContentEngineContext';
import { createPage, queryDatabase, archivePage } from '../services/notionService';
import { logService } from '../services/logService';
import { LogLevel } from '../types';

export interface BackupVersion {
    pageId: string;
    title: string;
    type: 'AUTO' | 'MANUAL';
    date: Date;
    memo?: string;
}

const AUTO_BACKUP_RETENTION_COUNT = 7;
const AUTO_REGEX = /^CEP_AUTO_BACKUP_(\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2})$/;
const MANUAL_REGEX = /^CEP_MANUAL_BACKUP_(\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}) \| (.*)$/;

export const useBackup = () => {
    const { currentUser, users, setUsers } = useAuth();
    const {
        settings, setSettings,
        accounts, setAccounts,
        schedules, setSchedules,
        prompts, setPrompts,
        systemConfig, setSystemConfig,
        userConfigs, setUserConfigs
    } = useSettings();
    const { contentItems, setContentItems } = useContentEngine();

    const [isLoading, setIsLoading] = useState(false);
    const [backups, setBackups] = useState<BackupVersion[]>([]);
    const [status, setStatus] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    
    const { backupNotionApiKey, backupNotionDatabaseId } = systemConfig;
    const isNotionConfigured = backupNotionApiKey && backupNotionDatabaseId;

    const showStatus = (type: 'success' | 'error', text: string) => {
        setStatus({ type, text });
        setTimeout(() => setStatus(null), 5000);
    };
    
    const parseBackupPage = (page: any): BackupVersion | null => {
        const title = page.properties.Name?.title?.[0]?.text?.content || '';
        const autoMatch = title.match(AUTO_REGEX);
        const manualMatch = title.match(MANUAL_REGEX);
        
        if (autoMatch) {
            const dateString = autoMatch[1].replace('_', 'T').replace(/-/g, ':').replace(/:/, '-').replace(/:/, '-');
            return {
                pageId: page.id,
                title,
                type: 'AUTO',
                date: new Date(dateString.replace(/_/g, 'T').replace(/-/g, ':').replace(':', '-').replace(':', '-') + 'Z'), // Adjust for parsing
            };
        }
        if (manualMatch) {
            return {
                pageId: page.id,
                title,
                type: 'MANUAL',
                date: new Date(manualMatch[1].replace(/_/g, 'T').replace(/-/g, ':').replace(':', '-').replace(':', '-') + 'Z'),
                memo: manualMatch[2],
            };
        }
        return null;
    };

    const fetchBackups = useCallback(async () => {
        if (!isNotionConfigured) return;
        setIsLoading(true);
        try {
            const pages = await queryDatabase(backupNotionApiKey, backupNotionDatabaseId);
            const parsedBackups = pages.map(parseBackupPage).filter((b): b is BackupVersion => b !== null);
            parsedBackups.sort((a, b) => b.date.getTime() - a.date.getTime()); // Newest first
            setBackups(parsedBackups);
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Unknown error';
            showStatus('error', `Failed to fetch backups: ${msg}`);
        } finally {
            setIsLoading(false);
        }
    }, [isNotionConfigured, backupNotionApiKey, backupNotionDatabaseId]);
    
    const cleanupOldBackups = async (allKnownBackups: BackupVersion[]) => {
        const autoBackups = allKnownBackups.filter(b => b.type === 'AUTO').sort((a, b) => b.date.getTime() - a.date.getTime());
        if (autoBackups.length > AUTO_BACKUP_RETENTION_COUNT) {
            const backupsToDelete = autoBackups.slice(AUTO_BACKUP_RETENTION_COUNT);
            for (const backup of backupsToDelete) {
                try {
                    await archivePage(backupNotionApiKey, backup.pageId);
                    logService.log(LogLevel.INFO, `Archived old auto backup: ${backup.title}`, { userId: 'System' });
                } catch (error) {
                     const msg = error instanceof Error ? error.message : 'Unknown error';
                     logService.log(LogLevel.ERROR, `Failed to archive old backup ${backup.title}: ${msg}`, { userId: 'System' });
                }
            }
        }
    };

    const createBackup = useCallback(async (isAuto: boolean, memo?: string) => {
        if (!isNotionConfigured) {
            showStatus('error', 'Backup Notion DB is not configured.');
            return;
        }
        setIsLoading(true);
        try {
            const timestamp = new Date().toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
            const title = isAuto
                ? `CEP_AUTO_BACKUP_${timestamp}`
                : `CEP_MANUAL_BACKUP_${timestamp} | ${memo || 'Manual Backup'}`;

            const backupState = { users, settings, accounts, schedules, prompts, systemConfig, userConfigs, contentItems };
            const backupJson = JSON.stringify(backupState, null, 2);
            
            await createPage(backupNotionApiKey, backupNotionDatabaseId, {
                'Name': { title: [{ text: { content: title } }] },
                'Content': { rich_text: [{ text: { content: backupJson } }] },
            });
            
            showStatus('success', `Backup '${title}' created successfully.`);
            logService.log(LogLevel.INFO, `New system backup created: ${title}`, { userId: currentUser?.id || 'System' });

            const updatedBackups = await queryDatabase(backupNotionApiKey, backupNotionDatabaseId);
            const parsed = updatedBackups.map(parseBackupPage).filter((b): b is BackupVersion => b !== null);
            setBackups(parsed.sort((a, b) => b.date.getTime() - a.date.getTime()));

            if (isAuto) {
                await cleanupOldBackups(parsed);
            }

        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Unknown error';
            showStatus('error', `Backup failed: ${msg}`);
        } finally {
            setIsLoading(false);
        }
    }, [isNotionConfigured, backupNotionApiKey, backupNotionDatabaseId, currentUser, users, settings, accounts, schedules, prompts, systemConfig, userConfigs, contentItems]);


    const restoreFromBackup = useCallback(async (pageId: string) => {
        if (!isNotionConfigured) return;
        setIsLoading(true);
        try {
            const pages = await queryDatabase(backupNotionApiKey, backupNotionDatabaseId);
            const targetPage = pages.find(p => p.id === pageId);
            if (!targetPage) throw new Error("Backup page not found.");

            const backupContent = targetPage.properties.Content?.rich_text?.[0]?.text?.content;
            if (!backupContent) throw new Error("Backup page is empty.");
            
            const restoredState = JSON.parse(backupContent);
            
            setUsers(restoredState.users || []);
            setSettings(restoredState.settings || {});
            setAccounts(restoredState.accounts || []);
            setSchedules(restoredState.schedules || []);
            setPrompts(restoredState.prompts || []);
            setSystemConfig(restoredState.systemConfig || {});
            setUserConfigs(restoredState.userConfigs || {});
            setContentItems(restoredState.contentItems || []);

            showStatus('success', 'System restore successful. Refresh recommended.');
            logService.log(LogLevel.WARN, `System state restored from backup page ID: ${pageId}`, { userId: currentUser?.id });
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Unknown error';
            showStatus('error', `Restore failed: ${msg}`);
        } finally {
            setIsLoading(false);
        }
    }, [isNotionConfigured, backupNotionApiKey, backupNotionDatabaseId, currentUser?.id, setUsers, setSettings, setAccounts, setSchedules, setPrompts, setSystemConfig, setUserConfigs, setContentItems]);

    return { isLoading, backups, status, fetchBackups, createBackup, restoreFromBackup };
};

import React, { useState, useEffect } from 'react';
import { useBackup, BackupVersion } from '../../../hooks/useBackup';
import { Spinner } from '../../Spinner';
import { DataMigration } from '../../settings/DataMigration';

const BackupRestoreTab: React.FC = () => {
    const { isLoading, backups, status, fetchBackups, createBackup, restoreFromBackup } = useBackup();
    const [memo, setMemo] = useState('');
    
    useEffect(() => {
        fetchBackups();
    }, [fetchBackups]);
    
    const handleManualBackup = () => {
        if (!memo.trim()) {
            alert('Please enter a memo for this manual backup.');
            return;
        }
        createBackup(false, memo);
        setMemo('');
    };

    const handleRestore = (backup: BackupVersion) => {
        if (window.confirm(`Are you sure you want to restore from this backup?\n\n[${backup.type}] ${backup.date.toLocaleString()}\n${backup.memo ? `Memo: ${backup.memo}` : ''}\n\nThis will overwrite ALL current settings, users, and content. This action cannot be undone.`)) {
            restoreFromBackup(backup.pageId);
        }
    };

    return (
        <section>
            <h3 className="text-lg font-semibold mb-3 text-yellow-300">Backup & Restore (Versioned)</h3>
            <div className="space-y-6">
                
                {/* Data Migration Section - New */}
                <div className="bg-gray-800 rounded-lg p-4">
                    <DataMigration />
                </div>
                
                {/* Manual Backup Section */}
                <div className="bg-gray-800 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-200 mb-2">Create Manual Snapshot</h4>
                    <p className="text-sm text-gray-400 mb-3">Create a named backup of the current system state. Manual backups are not automatically deleted.</p>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={memo}
                            onChange={(e) => setMemo(e.target.value)}
                            placeholder="e.g., 'Before user import'"
                            className="flex-grow bg-gray-700 border-gray-600 rounded-md px-3 py-2"
                            disabled={isLoading}
                        />
                        <button
                            onClick={handleManualBackup}
                            disabled={isLoading || !memo.trim()}
                            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-md font-semibold disabled:bg-gray-500"
                        >
                            {isLoading ? 'Wait...' : 'Save Snapshot'}
                        </button>
                    </div>
                </div>

                {/* Restore Section */}
                <div className="bg-gray-800 rounded-lg p-4">
                     <div className="flex justify-between items-center mb-3">
                        <h4 className="font-semibold text-gray-200">Available Backups</h4>
                         <button onClick={() => fetchBackups()} disabled={isLoading} className="text-sm px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded-md">Refresh List</button>
                     </div>
                     <p className="text-sm text-gray-400 mb-3">Select a version to restore the system to. Auto-backups are retained for 7 days.</p>
                     
                      {status && (
                        <p className={`text-sm mb-3 ${status.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>{status.text}</p>
                      )}

                     <div className="h-96 overflow-y-auto border border-gray-700 rounded-md bg-gray-900/50 p-2 space-y-2">
                        {isLoading && backups.length === 0 ? (
                            <div className="flex justify-center items-center h-full"><Spinner/></div>
                        ) : backups.length > 0 ? (
                            backups.map(backup => (
                                <div key={backup.pageId} className="flex items-center justify-between p-2 bg-gray-700 rounded-md">
                                    <div>
                                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${backup.type === 'AUTO' ? 'bg-green-800 text-green-300' : 'bg-purple-800 text-purple-300'}`}>{backup.type}</span>
                                        <span className="ml-2 font-mono text-sm text-gray-300">{backup.date.toLocaleString()}</span>
                                        {backup.memo && <p className="text-xs text-gray-400 mt-1 ml-2">Memo: {backup.memo}</p>}
                                    </div>
                                    <button
                                        onClick={() => handleRestore(backup)}
                                        disabled={isLoading}
                                        className="px-4 py-1.5 text-sm bg-red-600 hover:bg-red-700 rounded-md font-semibold disabled:bg-gray-500"
                                    >
                                        Restore
                                    </button>
                                </div>
                            ))
                        ) : (
                            <p className="text-center text-gray-500 py-10">No backups found in Notion DB.</p>
                        )}
                     </div>
                </div>
            </div>
        </section>
    );
};

export default BackupRestoreTab;
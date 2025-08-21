import React, { useMemo } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useLogs } from '../../../contexts/LogContext';
import { useContentEngine } from '../../../contexts/ContentEngineContext';
import { ContentStatus, LogLevel } from '../../../types';

const AdminStatsTab: React.FC = () => {
    const { users } = useAuth();
    const { logs } = useLogs();
    const { contentItems } = useContentEngine();

    const systemStats = useMemo(() => {
        return {
          totalContent: contentItems.length,
          published: contentItems.filter(c => c.status === ContentStatus.PUBLISHED).length,
          errorLogs: logs.filter(l => l.level === LogLevel.ERROR).length,
          totalUsers: users.length,
        }
    }, [contentItems, logs, users]);

    return (
        <section>
            <h3 className="text-lg font-semibold mb-3 text-purple-300">System Statistics</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-card p-4 rounded-lg text-center"><p className="text-2xl font-bold">{systemStats.totalUsers}</p><p className="text-sm text-muted-foreground">Total Users</p></div>
                <div className="bg-card p-4 rounded-lg text-center"><p className="text-2xl font-bold">{systemStats.totalContent}</p><p className="text-sm text-muted-foreground">Total Content</p></div>
                <div className="bg-card p-4 rounded-lg text-center"><p className="text-2xl font-bold">{systemStats.published}</p><p className="text-sm text-muted-foreground">Published</p></div>
                <div className="bg-card p-4 rounded-lg text-center"><p className="text-2xl font-bold text-destructive">{systemStats.errorLogs}</p><p className="text-sm text-muted-foreground">Errors</p></div>
            </div>
        </section>
    );
};

export default AdminStatsTab;

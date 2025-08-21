import React, { useState, useMemo } from 'react';
import { useLogs } from '../../../contexts/LogContext';
import { LogLevel } from '../../../types';

const LogLevelPill: React.FC<{ level: LogLevel }> = ({ level }) => {
    const styles = {
        [LogLevel.INFO]: 'bg-blue-900 text-blue-300',
        [LogLevel.WARN]: 'bg-yellow-900 text-yellow-300',
        [LogLevel.ERROR]: 'bg-red-900 text-red-300',
    }[level];
    return <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${styles}`}>{level}</span>
};

const AdminLogsTab: React.FC = () => {
    const { logs } = useLogs();
    const [logFilter, setLogFilter] = useState('');

    const filteredLogs = useMemo(() => {
        if (!logFilter) return logs;
        const lowerCaseFilter = logFilter.toLowerCase();
        return logs.filter(log => 
            log.userId?.toLowerCase().includes(lowerCaseFilter) ||
            log.message.toLowerCase().includes(lowerCaseFilter)
        );
    }, [logs, logFilter]);

    return (
        <section>
            <h3 className="text-lg font-semibold mb-3 text-purple-300">System Activity Log</h3>
            <div className="mb-4">
                <input 
                    type="text"
                    placeholder="Filter by User ID or message..."
                    value={logFilter}
                    onChange={(e) => setLogFilter(e.target.value)}
                    className="w-full bg-gray-700 border-gray-600 rounded-md px-4 py-2 text-white placeholder-gray-500"
                />
            </div>
            <div className="bg-gray-800 rounded-lg p-2 h-[60vh] overflow-y-auto">
                <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-gray-800 z-10">
                        <tr>
                            <th className="text-left p-2 font-medium text-gray-400">Time</th>
                            <th className="text-left p-2 font-medium text-gray-400">Level</th>
                            <th className="text-left p-2 font-medium text-gray-400">User ID</th>
                            <th className="text-left p-2 font-medium text-gray-400">Message</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredLogs.map(log => (
                            <tr key={log.id} className="border-t border-gray-700 hover:bg-gray-700/50">
                                <td className="p-2 text-gray-500 whitespace-nowrap">{new Date(log.timestamp).toLocaleTimeString()}</td>
                                <td className="p-2"><LogLevelPill level={log.level} /></td>
                                <td className="p-2 text-gray-400 font-mono text-xs">{log.userId || 'N/A'}</td>
                                <td className="p-2 text-gray-300">{log.message}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
};

export default AdminLogsTab;

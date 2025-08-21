import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { UserTier } from '../../../types';

interface IpAccessLog {
  timestamp: string;
  email: string;
  ip: string;
  allowed: boolean;
  userTier: UserTier;
}

const IpSecurityTab: React.FC = () => {
  const { currentUser } = useAuth();
  const [logs, setLogs] = useState<IpAccessLog[]>([]);
  const [allowedIps, setAllowedIps] = useState<string[]>(['14.63.67.93']);
  const isAdmin = currentUser?.tier === UserTier.ADMIN || currentUser?.tier === UserTier.SUPER_ADMIN;

  useEffect(() => {
    // Load access logs from localStorage
    const storedLogs = localStorage.getItem('cep-ip-access-logs');
    if (storedLogs) {
      setLogs(JSON.parse(storedLogs));
    }
  }, []);

  const clearLogs = () => {
    if (window.confirm('Are you sure you want to clear all IP access logs?')) {
      localStorage.removeItem('cep-ip-access-logs');
      setLogs([]);
    }
  };

  const exportLogs = () => {
    const csv = [
      'Timestamp,Email,IP Address,Access,User Tier',
      ...logs.map(log => 
        `"${log.timestamp}","${log.email}","${log.ip}","${log.allowed ? 'ALLOWED' : 'DENIED'}","${log.userTier}"`
      )
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ip-access-logs-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-3 text-warning">IP Security Management</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Monitor and manage IP-based access restrictions. Super Admin accounts have unrestricted access.
        </p>
      </div>

      {/* Current Configuration */}
      <div className="bg-card rounded-lg p-4">
        <h4 className="font-semibold text-foreground mb-3">Current Configuration</h4>
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium text-muted-foreground">Allowed External IPs:</label>
            <div className="mt-1 p-2 bg-secondary rounded-md">
              <code className="text-xs">{allowedIps.join(', ')}</code>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">Internal IP Ranges (Always Allowed):</label>
            <div className="mt-1 p-2 bg-secondary rounded-md space-y-1">
              <code className="text-xs block">10.0.0.0 - 10.255.255.255</code>
              <code className="text-xs block">172.16.0.0 - 172.31.255.255</code>
              <code className="text-xs block">192.168.0.0 - 192.168.255.255</code>
              <code className="text-xs block">127.0.0.0 - 127.255.255.255 (localhost)</code>
            </div>
          </div>
          <div className="p-3 bg-info/20 rounded-md border border-info">
            <p className="text-sm">
              <strong>Note:</strong> Super Admin accounts can access from any IP address.
              All other user tiers are restricted to the allowed IPs listed above.
            </p>
          </div>
        </div>
      </div>

      {/* Access Logs */}
      {isAdmin && (
        <div className="bg-card rounded-lg p-4">
          <div className="flex justify-between items-center mb-3">
            <h4 className="font-semibold text-foreground">Recent Access Logs</h4>
            <div className="flex gap-2">
              <button 
                onClick={exportLogs}
                disabled={logs.length === 0}
                className="px-3 py-1.5 text-sm bg-primary hover:bg-primary/90 rounded-md font-semibold disabled:bg-muted disabled:cursor-not-allowed"
              >
                Export CSV
              </button>
              <button 
                onClick={clearLogs}
                disabled={logs.length === 0}
                className="px-3 py-1.5 text-sm bg-destructive hover:bg-destructive/90 rounded-md font-semibold disabled:bg-muted disabled:cursor-not-allowed"
              >
                Clear Logs
              </button>
            </div>
          </div>
          
          {logs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-secondary/50">
                  <tr>
                    <th className="text-left p-2 font-semibold">Timestamp</th>
                    <th className="text-left p-2 font-semibold">Email</th>
                    <th className="text-left p-2 font-semibold">IP Address</th>
                    <th className="text-left p-2 font-semibold">User Tier</th>
                    <th className="text-center p-2 font-semibold">Access</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.slice(-50).reverse().map((log, index) => (
                    <tr key={index} className="border-b border-border hover:bg-secondary/30">
                      <td className="p-2 text-muted-foreground text-xs">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="p-2">{log.email}</td>
                      <td className="p-2 font-mono text-xs">{log.ip}</td>
                      <td className="p-2">
                        <span className={`px-2 py-0.5 text-xs rounded-full ${
                          log.userTier === UserTier.SUPER_ADMIN ? 'bg-destructive/20 text-destructive' :
                          log.userTier === UserTier.ADMIN ? 'bg-warning/20 text-warning' :
                          'bg-primary/20 text-primary'
                        }`}>
                          {log.userTier}
                        </span>
                      </td>
                      <td className="p-2 text-center">
                        <span className={`px-2 py-0.5 text-xs rounded-full ${
                          log.allowed ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'
                        }`}>
                          {log.allowed ? 'ALLOWED' : 'DENIED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No access logs available</p>
          )}
        </div>
      )}
    </section>
  );
};

export default IpSecurityTab;
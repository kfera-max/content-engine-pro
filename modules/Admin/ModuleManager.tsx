import React, { useState, useEffect } from 'react';
import { ModuleCapabilities, ModuleStateAction, DataRetentionOption } from '../../types/modules';
import { MODULES_REGISTRY } from '../../config/modules.config';
import { useModuleCapabilities } from '../../hooks/useModuleAccess';

export const ModuleManager: React.FC = () => {
  const { capabilities, isLoading } = useModuleCapabilities();
  const [updatingModule, setUpdatingModule] = useState<string | null>(null);
  const [showUninstallModal, setShowUninstallModal] = useState<string | null>(null);

  const handleModuleAction = async (moduleKey: string, action: ModuleStateAction['type']) => {
    setUpdatingModule(moduleKey);

    try {
      const response = await fetch(`/api/modules/${moduleKey}/state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(`Failed to ${action.toLowerCase()} module: ${error.message}`);
        return;
      }

      // Refresh capabilities
      window.location.reload(); // Simple refresh for now
    } catch (error) {
      console.error('Module action failed:', error);
      alert('Failed to update module state');
    } finally {
      setUpdatingModule(null);
    }
  };

  const handleUninstall = async (moduleKey: string, dataRetention: DataRetentionOption) => {
    setUpdatingModule(moduleKey);

    try {
      const response = await fetch(`/api/modules/${moduleKey}/state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'UNINSTALL',
          dataRetention,
          reason: 'Manual uninstall by admin',
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(`Failed to uninstall module: ${error.message}`);
        return;
      }

      setShowUninstallModal(null);
      window.location.reload();
    } catch (error) {
      console.error('Module uninstall failed:', error);
      alert('Failed to uninstall module');
    } finally {
      setUpdatingModule(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Module Management</h1>
        <p className="text-muted-foreground">
          Control module access, visibility, and data retention for your organization
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Object.entries(MODULES_REGISTRY).map(([key, module]) => {
          const capability = capabilities.find(c => c.moduleKey === key);
          const isEnabled = capability?.enabled || false;
          const isVisible = capability?.visible ?? true;

          return (
            <div
              key={key}
              className={`border rounded-lg p-6 transition-all ${
                isEnabled ? 'border-primary/50 bg-primary/5' : 'border-border'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{module.icon}</span>
                  <div>
                    <h3 className="font-semibold text-foreground">{module.name}</h3>
                    <span className="text-xs text-muted-foreground">v{module.version}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {isEnabled && (
                    <span className="px-2 py-1 text-xs bg-primary/20 text-primary rounded">
                      Enabled
                    </span>
                  )}
                  {!isVisible && (
                    <span className="px-2 py-1 text-xs bg-muted text-muted-foreground rounded">
                      Hidden
                    </span>
                  )}
                </div>
              </div>

              <p className="text-sm text-muted-foreground mb-4">
                {module.description}
              </p>

              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => handleModuleAction(key, isEnabled ? 'DISABLE' : 'ENABLE')}
                    disabled={updatingModule === key}
                    className={`flex-1 px-3 py-2 text-sm font-medium rounded transition-colors ${
                      isEnabled
                        ? 'bg-destructive/10 text-destructive hover:bg-destructive/20'
                        : 'bg-primary text-primary-foreground hover:bg-primary/90'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {updatingModule === key ? '...' : isEnabled ? 'Disable' : 'Enable'}
                  </button>

                  <button
                    onClick={() => handleModuleAction(key, isVisible ? 'HIDE' : 'SHOW')}
                    disabled={updatingModule === key || !isEnabled}
                    className="flex-1 px-3 py-2 text-sm font-medium bg-secondary text-secondary-foreground rounded hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isVisible ? 'Hide' : 'Show'}
                  </button>
                </div>

                <button
                  onClick={() => setShowUninstallModal(key)}
                  disabled={updatingModule === key || isEnabled}
                  className="w-full px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Uninstall
                </button>
              </div>

              {module.dependencies && module.dependencies.length > 0 && (
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-xs text-muted-foreground">
                    Dependencies: {module.dependencies.join(', ')}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Uninstall Modal */}
      {showUninstallModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-lg p-6 max-w-md w-full">
            <h2 className="text-xl font-semibold mb-4">
              Uninstall {MODULES_REGISTRY[showUninstallModal].name}?
            </h2>

            <div className="bg-destructive/10 border border-destructive/20 rounded p-3 mb-4">
              <p className="text-sm text-destructive">
                ⚠️ This action will remove the module and stop all related processes.
              </p>
            </div>

            <p className="text-sm text-muted-foreground mb-4">
              Choose how to handle the module's data:
            </p>

            <div className="space-y-2 mb-6">
              <button
                onClick={() => handleUninstall(showUninstallModal, 'keep')}
                className="w-full p-3 text-left border border-border rounded hover:bg-muted/50 transition-colors"
              >
                <div className="font-medium text-sm">Keep Data</div>
                <div className="text-xs text-muted-foreground">
                  Preserve all data for potential reinstallation
                </div>
              </button>

              <button
                onClick={() => handleUninstall(showUninstallModal, 'archive')}
                className="w-full p-3 text-left border border-border rounded hover:bg-muted/50 transition-colors"
              >
                <div className="font-medium text-sm">Archive Data (30 days)</div>
                <div className="text-xs text-muted-foreground">
                  Archive data for 30 days then delete
                </div>
              </button>

              <button
                onClick={() => handleUninstall(showUninstallModal, 'delete')}
                className="w-full p-3 text-left border border-destructive/50 rounded hover:bg-destructive/10 transition-colors"
              >
                <div className="font-medium text-sm text-destructive">Delete Immediately</div>
                <div className="text-xs text-muted-foreground">
                  Permanently delete all module data (cannot be undone)
                </div>
              </button>
            </div>

            <button
              onClick={() => setShowUninstallModal(null)}
              className="w-full px-4 py-2 bg-secondary text-secondary-foreground rounded hover:bg-secondary/80 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
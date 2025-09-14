// Module Management System Types

export type ModuleStatus = 'installed' | 'enabled' | 'disabled' | 'uninstalled';
export type DataRetentionOption = 'keep' | 'archive' | 'delete';

export interface Module {
  id: string;
  key: string;
  name: string;
  description: string;
  version: string;
  category: 'content' | 'ai' | 'analytics' | 'social' | 'utility';
  icon?: string;
  minPlatformVersion?: string;
  dependencies?: string[];
  requiredPermissions?: string[];
}

export interface TenantModule {
  tenantId: string;
  moduleId: string;
  status: ModuleStatus;
  visible: boolean;
  config?: Record<string, any>;
  licenseTier?: 'free' | 'basic' | 'pro' | 'enterprise';
  installedAt?: Date;
  disabledAt?: Date;
  disabledReason?: string;
  dataRetention?: {
    option: DataRetentionOption;
    retentionUntil?: Date;
  };
}

export interface ModuleCapabilities {
  moduleKey: string;
  enabled: boolean;
  visible: boolean;
  config?: Record<string, any>;
  features?: string[];
}

export interface ModuleStateAction {
  type: 'ENABLE' | 'DISABLE' | 'HIDE' | 'SHOW' | 'UNINSTALL';
  moduleKey: string;
  reason?: string;
  dataRetention?: DataRetentionOption;
}
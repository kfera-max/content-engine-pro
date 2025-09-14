// Module Management Service

// In-memory storage for demo (replace with database in production)
const moduleStates = new Map();

// Initialize with default states
const initializeDefaultStates = (tenantId) => {
  const defaultStates = {
    contentEngine: {
      status: 'enabled',
      visible: true,
      features: ['realtime-generation', 'trend-analysis'],
      config: {}
    },
    aiConsultant: {
      status: 'enabled',
      visible: true,
      features: ['document-upload', 'file-analysis'],
      config: {}
    },
    youtubeAnalyzer: {
      status: 'disabled',
      visible: true,
      features: [],
      config: {}
    },
    viralShorts: {
      status: 'disabled',
      visible: true,
      features: [],
      config: {}
    },
  };

  moduleStates.set(tenantId, defaultStates);
  return defaultStates;
};

/**
 * Get module state for a tenant
 */
async function getModuleState(tenantId, moduleKey) {
  let tenantModules = moduleStates.get(tenantId);

  if (!tenantModules) {
    tenantModules = initializeDefaultStates(tenantId);
  }

  return tenantModules[moduleKey];
}

/**
 * Get all module capabilities for a tenant
 */
async function getTenantCapabilities(tenantId) {
  let tenantModules = moduleStates.get(tenantId);

  if (!tenantModules) {
    tenantModules = initializeDefaultStates(tenantId);
  }

  const capabilities = Object.entries(tenantModules).map(([key, state]) => ({
    moduleKey: key,
    enabled: state.status === 'enabled',
    visible: state.visible,
    config: state.config,
    features: state.features,
  }));

  return capabilities;
}

/**
 * Update module state
 */
async function updateModuleState(tenantId, moduleKey, action) {
  let tenantModules = moduleStates.get(tenantId);

  if (!tenantModules) {
    tenantModules = initializeDefaultStates(tenantId);
  }

  const currentState = tenantModules[moduleKey];
  if (!currentState) {
    throw new Error(`Module ${moduleKey} not found`);
  }

  switch (action.type) {
    case 'ENABLE':
      currentState.status = 'enabled';
      currentState.disabledAt = null;
      currentState.disabledReason = null;
      break;

    case 'DISABLE':
      currentState.status = 'disabled';
      currentState.disabledAt = new Date();
      currentState.disabledReason = action.reason;
      break;

    case 'HIDE':
      currentState.visible = false;
      break;

    case 'SHOW':
      currentState.visible = true;
      break;

    case 'UNINSTALL':
      currentState.status = 'uninstalled';
      currentState.visible = false;
      currentState.dataRetention = {
        option: action.dataRetention || 'keep',
        retentionUntil: action.dataRetention === 'archive'
          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
          : null,
      };
      // Trigger cleanup jobs here
      scheduleModuleCleanup(tenantId, moduleKey, currentState.dataRetention);
      break;

    default:
      throw new Error(`Unknown action type: ${action.type}`);
  }

  tenantModules[moduleKey] = currentState;
  moduleStates.set(tenantId, tenantModules);

  // Log the action for audit
  console.log(`Module state updated: Tenant=${tenantId}, Module=${moduleKey}, Action=${action.type}`);

  return currentState;
}

/**
 * Schedule cleanup jobs for uninstalled modules
 */
function scheduleModuleCleanup(tenantId, moduleKey, dataRetention) {
  console.log(`Scheduling cleanup for ${moduleKey} (tenant: ${tenantId})`);

  // In production, this would:
  // 1. Cancel active jobs/webhooks
  // 2. Revoke API keys
  // 3. Clear caches
  // 4. Archive or delete data based on retention policy
  // 5. Update billing/subscriptions

  if (dataRetention.option === 'delete') {
    console.log(`Immediate data deletion scheduled for ${moduleKey}`);
  } else if (dataRetention.option === 'archive') {
    console.log(`Data archival scheduled for ${moduleKey} until ${dataRetention.retentionUntil}`);
  }
}

/**
 * Check module dependencies
 */
async function checkDependencies(tenantId, moduleKey) {
  const moduleConfig = require('../../config/modules.config');
  const module = moduleConfig.MODULES_REGISTRY[moduleKey];

  if (!module || !module.dependencies) {
    return { valid: true, missing: [] };
  }

  const tenantModules = moduleStates.get(tenantId) || initializeDefaultStates(tenantId);
  const missing = [];

  for (const dep of module.dependencies) {
    const depState = tenantModules[dep];
    if (!depState || depState.status !== 'enabled') {
      missing.push(dep);
    }
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}

module.exports = {
  getModuleState,
  getTenantCapabilities,
  updateModuleState,
  checkDependencies,
};
// Module Management API Routes

const express = require('express');
const router = express.Router();
const {
  getTenantCapabilities,
  updateModuleState,
  checkDependencies,
} = require('../services/moduleService');

/**
 * Get current tenant's module capabilities
 */
router.get('/me/capabilities', async (req, res) => {
  try {
    const tenantId = req.session?.tenantId || req.headers['x-tenant-id'] || 'default';
    const capabilities = await getTenantCapabilities(tenantId);

    res.json({
      tenantId,
      capabilities,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to get capabilities:', error);
    res.status(500).json({
      error: 'CAPABILITIES_FETCH_FAILED',
      message: 'Failed to retrieve module capabilities',
    });
  }
});

/**
 * Update module state (admin only)
 */
router.post('/modules/:moduleKey/state', async (req, res) => {
  try {
    const { moduleKey } = req.params;
    const { action, reason, dataRetention } = req.body;
    const tenantId = req.session?.tenantId || req.headers['x-tenant-id'] || 'default';

    // TODO: Add admin permission check here
    // if (!req.user?.isAdmin) {
    //   return res.status(403).json({ error: 'ADMIN_REQUIRED' });
    // }

    // Check dependencies if enabling
    if (action === 'ENABLE') {
      const depCheck = await checkDependencies(tenantId, moduleKey);
      if (!depCheck.valid) {
        return res.status(400).json({
          error: 'DEPENDENCY_CHECK_FAILED',
          message: 'Required modules are not enabled',
          missing: depCheck.missing,
        });
      }
    }

    const newState = await updateModuleState(tenantId, moduleKey, {
      type: action,
      reason,
      dataRetention,
    });

    res.json({
      moduleKey,
      newState,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to update module state:', error);
    res.status(500).json({
      error: 'STATE_UPDATE_FAILED',
      message: error.message || 'Failed to update module state',
    });
  }
});

/**
 * Check module dependencies
 */
router.get('/modules/:moduleKey/dependencies', async (req, res) => {
  try {
    const { moduleKey } = req.params;
    const tenantId = req.session?.tenantId || req.headers['x-tenant-id'] || 'default';

    const depCheck = await checkDependencies(tenantId, moduleKey);

    res.json({
      moduleKey,
      dependencies: depCheck,
    });
  } catch (error) {
    console.error('Failed to check dependencies:', error);
    res.status(500).json({
      error: 'DEPENDENCY_CHECK_FAILED',
      message: 'Failed to check module dependencies',
    });
  }
});

module.exports = router;
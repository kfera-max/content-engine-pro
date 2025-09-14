// Module Access Control Middleware

const { getModuleState } = require('../services/moduleService');

/**
 * Middleware to check if a module is enabled for the current tenant
 * @param {string} moduleKey - The module identifier
 * @returns {Function} Express middleware
 */
function requireModule(moduleKey) {
  return async (req, res, next) => {
    try {
      // Get tenant ID from session or request
      const tenantId = req.session?.tenantId || req.headers['x-tenant-id'] || 'default';

      // Check module state
      const moduleState = await getModuleState(tenantId, moduleKey);

      if (!moduleState || moduleState.status !== 'enabled') {
        return res.status(403).json({
          error: 'MODULE_DISABLED',
          message: `Module '${moduleKey}' is not enabled for this tenant`,
          moduleKey,
        });
      }

      // Attach module config to request for downstream use
      req.moduleConfig = moduleState.config || {};
      req.moduleFeatures = moduleState.features || [];

      next();
    } catch (error) {
      console.error(`Module check failed for ${moduleKey}:`, error);
      return res.status(500).json({
        error: 'MODULE_CHECK_FAILED',
        message: 'Failed to verify module access',
      });
    }
  };
}

/**
 * Middleware to check if a specific feature is enabled
 * @param {string} moduleKey - The module identifier
 * @param {string} featureFlag - The feature flag to check
 */
function requireFeature(moduleKey, featureFlag) {
  return async (req, res, next) => {
    try {
      const tenantId = req.session?.tenantId || req.headers['x-tenant-id'] || 'default';

      const moduleState = await getModuleState(tenantId, moduleKey);

      if (!moduleState || moduleState.status !== 'enabled') {
        return res.status(403).json({
          error: 'MODULE_DISABLED',
          message: `Module '${moduleKey}' is not enabled`,
        });
      }

      const features = moduleState.features || [];
      if (!features.includes(featureFlag)) {
        return res.status(403).json({
          error: 'FEATURE_DISABLED',
          message: `Feature '${featureFlag}' is not enabled`,
          moduleKey,
          featureFlag,
        });
      }

      next();
    } catch (error) {
      console.error(`Feature check failed for ${moduleKey}/${featureFlag}:`, error);
      return res.status(500).json({
        error: 'FEATURE_CHECK_FAILED',
        message: 'Failed to verify feature access',
      });
    }
  };
}

module.exports = {
  requireModule,
  requireFeature,
};
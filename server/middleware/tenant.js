/**
 * Tenant Middleware
 * Ensures tenantId is present on all protected requests.
 * The tenantId is injected by the auth middleware from the JWT token.
 * 
 * This middleware provides an additional layer of security by
 * verifying that all database operations are tenant-scoped.
 * 
 * Usage: Place AFTER auth middleware in the middleware chain.
 */
const tenant = (req, res, next) => {
  // tenantId should already be set by auth middleware
  if (!req.tenantId) {
    return res.status(403).json({
      success: false,
      message: 'Tenant context not found. Access denied.',
    });
  }

  // Inject tenantId into request body for create operations
  if (req.body && (req.method === 'POST' || req.method === 'PUT')) {
    req.body.tenantId = req.tenantId;
  }

  // Inject tenantId into query for read operations
  if (!req.query) req.query = {};
  req.query.tenantId = req.tenantId;

  next();
};

module.exports = tenant;

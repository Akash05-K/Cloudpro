/**
 * Role Check Middleware
 * Restricts route access based on user roles.
 * Must be used AFTER auth middleware.
 * 
 * @param {...string} roles - Allowed roles (e.g., 'admin', 'user')
 * @returns {Function} Express middleware function
 * 
 * Usage:
 *   router.delete('/projects/:id', auth, roleCheck('admin'), deleteProject);
 */
const roleCheck = (...roles) => {
  return (req, res, next) => {
    if (!req.userRole) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. No role assigned.',
      });
    }

    if (!roles.includes(req.userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.userRole}.`,
      });
    }

    next();
  };
};

module.exports = roleCheck;

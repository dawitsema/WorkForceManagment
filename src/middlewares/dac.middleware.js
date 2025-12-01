const { createAuditLog } = require('../services/audit.service');

/**
 * DAC (Discretionary Access Control) Middleware
 * Checks if user owns the resource or has been granted access
 */
const dacMiddleware = (options = {}) => {
  const {
    resourceIdParam = 'id',
    checkOwnership = true,
    checkPermissions = true,
  } = options;
  
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }
      
      const resourceId = req.params[resourceIdParam] || req.body[resourceIdParam];
      
      if (!resourceId) {
        return res.status(400).json({
          success: false,
          message: 'Resource ID is required',
        });
      }
      
      // Check ownership
      if (checkOwnership) {
        const userOwnedResources = req.user.ownedResources || [];
        const isOwner = userOwnedResources.some(
          resource => resource.toString() === resourceId.toString()
        );
        
        if (isOwner) {
          req.dacAccess = 'OWNER';
          return next();
        }
      }
      
      // Check if user has explicit permission for this resource
      if (checkPermissions) {
        // This would typically check a ResourceAccess model
        // For now, we'll check if the user has permissions that match the resource
        const userPermissions = req.user.permissions || [];
        const resourceType = req.path.split('/')[1]; // Extract resource type from path
        
        const hasPermission = userPermissions.some(perm => {
          return perm.resource === resourceType && 
                 ['READ', 'UPDATE', 'DELETE', 'MANAGE'].includes(perm.action);
        });
        
        if (hasPermission) {
          req.dacAccess = 'GRANTED';
          return next();
        }
      }
      
      // Access denied
      await createAuditLog({
        userId: req.user._id,
        username: req.user.username,
        action: 'RESOURCE_ACCESSED',
        resource: req.path,
        resourceId: resourceId,
        accessControlModel: 'DAC',
        status: 'DENIED',
        statusCode: 403,
        errorMessage: 'User does not own this resource and has no granted access',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        isSuspicious: true,
        riskLevel: 'MEDIUM',
      });
      
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not have permission to access this resource',
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error in DAC authorization',
        error: error.message,
      });
    }
  };
};

/**
 * Check if user owns a resource
 */
const isResourceOwner = (user, resourceId) => {
  const userOwnedResources = user.ownedResources || [];
  return userOwnedResources.some(
    resource => resource.toString() === resourceId.toString()
  );
};

module.exports = {
  dacMiddleware,
  isResourceOwner,
};


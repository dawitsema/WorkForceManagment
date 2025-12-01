const Permission = require('../models/permission.model');
const { createAuditLog } = require('../services/audit.service');

/**
 * RBAC (Role-Based Access Control) Middleware
 * Checks if user has required role or permission
 */
const rbacMiddleware = (options) => {
  // Options can be: { roles: ['ADMIN'], permissions: ['USER:READ'] }
  const { roles, permissions, requireAll = false } = options || {};
  
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }
      
      // Check roles
      if (roles && roles.length > 0) {
        const userRoles = req.user.roles || [];
        const userRoleNames = userRoles.map(role => role.name?.toUpperCase());
        const requiredRoleNames = roles.map(r => r.toUpperCase());
        
        const hasRole = requireAll
          ? requiredRoleNames.every(r => userRoleNames.includes(r))
          : requiredRoleNames.some(r => userRoleNames.includes(r));
        
        if (!hasRole) {
          await createAuditLog({
            userId: req.user._id,
            username: req.user.username,
            action: 'RESOURCE_ACCESSED',
            resource: req.path,
            accessControlModel: 'RBAC',
            status: 'DENIED',
            statusCode: 403,
            errorMessage: `Required role(s): ${roles.join(', ')}`,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
            isSuspicious: true,
            riskLevel: 'MEDIUM',
          });
          
          return res.status(403).json({
            success: false,
            message: 'Access denied: Insufficient role privileges',
            required: roles,
          });
        }
      }
      
      // Check permissions
      if (permissions && permissions.length > 0) {
        const userPermissions = req.user.permissions || [];
        const userRolePermissions = [];
        
        // Get permissions from roles
        for (const role of req.user.roles || []) {
          if (role.permissions) {
            userRolePermissions.push(...role.permissions);
          }
        }
        
        // Combine user permissions and role permissions
        const allPermissions = [...userPermissions, ...userRolePermissions];
        
        // Check if user has required permissions
        const hasPermission = requireAll
          ? permissions.every(required => {
              const [resource, action] = required.split(':');
              return allPermissions.some(perm => 
                perm.resource === resource && perm.action === action
              );
            })
          : permissions.some(required => {
              const [resource, action] = required.split(':');
              return allPermissions.some(perm => 
                perm.resource === resource && perm.action === action
              );
            });
        
        if (!hasPermission) {
          await createAuditLog({
            userId: req.user._id,
            username: req.user.username,
            action: 'RESOURCE_ACCESSED',
            resource: req.path,
            accessControlModel: 'RBAC',
            status: 'DENIED',
            statusCode: 403,
            errorMessage: `Required permission(s): ${permissions.join(', ')}`,
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
            isSuspicious: true,
            riskLevel: 'MEDIUM',
          });
          
          return res.status(403).json({
            success: false,
            message: 'Access denied: Insufficient permissions',
            required: permissions,
          });
        }
      }
      
      // Access granted
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error in RBAC authorization',
        error: error.message,
      });
    }
  };
};

/**
 * Check if user has role
 */
const hasRole = (user, roleName) => {
  const userRoles = user.roles || [];
  return userRoles.some(role => role.name?.toUpperCase() === roleName.toUpperCase());
};

/**
 * Check if user has permission
 */
const hasPermission = async (user, resource, action) => {
  // Check direct permissions
  const userPermissions = user.permissions || [];
  const hasDirectPermission = userPermissions.some(perm => 
    perm.resource === resource && perm.action === action
  );
  
  if (hasDirectPermission) return true;
  
  // Check role permissions
  for (const role of user.roles || []) {
    if (role.permissions) {
      const hasRolePermission = role.permissions.some(perm => 
        perm.resource === resource && perm.action === action
      );
      if (hasRolePermission) return true;
    }
  }
  
  return false;
};

module.exports = {
  rbacMiddleware,
  hasRole,
  hasPermission,
};


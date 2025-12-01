const { createAuditLog } = require('../services/audit.service');

/**
 * MAC (Mandatory Access Control) Middleware
 * Enforces security clearance levels
 * 
 * Security levels: PUBLIC < INTERNAL < CONFIDENTIAL < SECRET < TOP_SECRET
 */
const macMiddleware = (requiredLevel) => {
  const securityLevels = {
    PUBLIC: 0,
    INTERNAL: 1,
    CONFIDENTIAL: 2,
    SECRET: 3,
    TOP_SECRET: 4,
  };
  
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }
      
      const userLevel = req.user.securityLevel || 'PUBLIC';
      const requiredLevelValue = securityLevels[requiredLevel] || 0;
      const userLevelValue = securityLevels[userLevel] || 0;
      
      // User must have equal or higher security level
      if (userLevelValue < requiredLevelValue) {
        await createAuditLog({
          userId: req.user._id,
          username: req.user.username,
          action: 'RESOURCE_ACCESSED',
          resource: req.path,
          accessControlModel: 'MAC',
          status: 'DENIED',
          statusCode: 403,
          errorMessage: `Insufficient security clearance. Required: ${requiredLevel}, User: ${userLevel}`,
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
          isSuspicious: true,
          riskLevel: 'HIGH',
        });
        
        return res.status(403).json({
          success: false,
          message: 'Access denied: Insufficient security clearance',
          required: requiredLevel,
          current: userLevel,
        });
      }
      
      // Access granted
      req.macLevel = userLevel;
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error in MAC authorization',
        error: error.message,
      });
    }
  };
};

/**
 * Check if user has minimum security level
 */
const hasSecurityLevel = (user, requiredLevel) => {
  const securityLevels = {
    PUBLIC: 0,
    INTERNAL: 1,
    CONFIDENTIAL: 2,
    SECRET: 3,
    TOP_SECRET: 4,
  };
  
  const userLevel = user.securityLevel || 'PUBLIC';
  return (securityLevels[userLevel] || 0) >= (securityLevels[requiredLevel] || 0);
};

module.exports = {
  macMiddleware,
  hasSecurityLevel,
};


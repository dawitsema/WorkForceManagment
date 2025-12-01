const Permission = require('../models/permission.model');
const { createAuditLog } = require('../services/audit.service');

/**
 * ABAC (Attribute-Based Access Control) Middleware
 * Evaluates access based on user attributes, resource attributes, and environment
 */
const abacMiddleware = (policy) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }
      
      // Evaluate ABAC policy
      const result = await evaluateABACPolicy(policy, req);
      
      if (!result.allowed) {
        await createAuditLog({
          userId: req.user._id,
          username: req.user.username,
          action: 'RESOURCE_ACCESSED',
          resource: req.path,
          accessControlModel: 'ABAC',
          status: 'DENIED',
          statusCode: 403,
          errorMessage: result.reason || 'ABAC policy violation',
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
          isSuspicious: result.isSuspicious || false,
          riskLevel: result.riskLevel || 'MEDIUM',
        });
        
        return res.status(403).json({
          success: false,
          message: result.reason || 'Access denied: Policy violation',
        });
      }
      
      // Access granted
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error in ABAC authorization',
        error: error.message,
      });
    }
  };
};

/**
 * Evaluate ABAC policy
 */
const evaluateABACPolicy = async (policy, req) => {
  const { subject, resource, action, environment } = policy;
  
  // Evaluate subject attributes (user attributes)
  if (subject && !evaluateSubjectAttributes(subject, req.user)) {
    return {
      allowed: false,
      reason: 'User attributes do not meet policy requirements',
    };
  }
  
  // Evaluate resource attributes
  if (resource && !evaluateResourceAttributes(resource, req)) {
    return {
      allowed: false,
      reason: 'Resource attributes do not meet policy requirements',
    };
  }
  
  // Evaluate environment attributes (time, location, etc.)
  if (environment && !evaluateEnvironmentAttributes(environment, req)) {
    return {
      allowed: false,
      reason: 'Environment conditions do not meet policy requirements',
      isSuspicious: true,
      riskLevel: 'MEDIUM',
    };
  }
  
  // Evaluate action conditions
  if (action && !evaluateActionConditions(action, req)) {
    return {
      allowed: false,
      reason: 'Action conditions not met',
    };
  }
  
  return { allowed: true };
};

/**
 * Evaluate subject (user) attributes
 */
const evaluateSubjectAttributes = (subjectPolicy, user) => {
  const userAttrs = user.attributes || {};
  
  // Check department
  if (subjectPolicy.department) {
    const allowed = Array.isArray(subjectPolicy.department)
      ? subjectPolicy.department
      : [subjectPolicy.department];
    
    if (!allowed.includes(userAttrs.department)) {
      return false;
    }
  }
  
  // Check location
  if (subjectPolicy.location) {
    const allowed = Array.isArray(subjectPolicy.location)
      ? subjectPolicy.location
      : [subjectPolicy.location];
    
    if (!allowed.includes(userAttrs.location)) {
      return false;
    }
  }
  
  // Check clearance level
  if (subjectPolicy.minClearanceLevel !== undefined) {
    if ((userAttrs.clearanceLevel || 0) < subjectPolicy.minClearanceLevel) {
      return false;
    }
  }
  
  // Check job title
  if (subjectPolicy.jobTitles) {
    const allowed = Array.isArray(subjectPolicy.jobTitles)
      ? subjectPolicy.jobTitles
      : [subjectPolicy.jobTitles];
    
    if (!allowed.includes(userAttrs.jobTitle)) {
      return false;
    }
  }
  
  // Check security level
  if (subjectPolicy.securityLevel) {
    const securityLevels = {
      PUBLIC: 0,
      INTERNAL: 1,
      CONFIDENTIAL: 2,
      SECRET: 3,
      TOP_SECRET: 4,
    };
    
    const userLevel = securityLevels[user.securityLevel] || 0;
    const requiredLevel = securityLevels[subjectPolicy.securityLevel] || 0;
    
    if (userLevel < requiredLevel) {
      return false;
    }
  }
  
  // Check custom attributes
  if (subjectPolicy.customAttributes) {
    for (const [key, value] of Object.entries(subjectPolicy.customAttributes)) {
      if (userAttrs.customAttributes?.[key] !== value) {
        return false;
      }
    }
  }
  
  return true;
};

/**
 * Evaluate resource attributes
 */
const evaluateResourceAttributes = (resourcePolicy, req) => {
  // This would typically check resource attributes from database
  // For now, we'll use request parameters and path
  
  const resourceType = req.path.split('/')[1];
  const resourceId = req.params.id;
  
  // Check resource type
  if (resourcePolicy.type && resourcePolicy.type !== resourceType) {
    return false;
  }
  
  // Check resource classification
  if (resourcePolicy.classification) {
    // This would typically come from resource metadata
    // For now, we'll assume it's passed in request
    const resourceClassification = req.resource?.classification;
    if (resourceClassification !== resourcePolicy.classification) {
      return false;
    }
  }
  
  return true;
};

/**
 * Evaluate environment attributes
 */
const evaluateEnvironmentAttributes = (envPolicy, req) => {
  const now = new Date();
  
  // Check time restrictions
  if (envPolicy.time) {
    const currentDay = now.getDay();
    const currentHour = now.getHours();
    
    if (envPolicy.time.allowedDays && !envPolicy.time.allowedDays.includes(currentDay)) {
      return false;
    }
    
    if (envPolicy.time.allowedHours) {
      const { start, end } = envPolicy.time.allowedHours;
      if (currentHour < start || currentHour >= end) {
        return false;
      }
    }
  }
  
  // Check location/IP restrictions
  if (envPolicy.location) {
    const ipAddress = req.ip || req.connection.remoteAddress;
    
    if (envPolicy.location.blockedIPs?.includes(ipAddress)) {
      return false;
    }
    
    if (envPolicy.location.allowedIPs && !envPolicy.location.allowedIPs.includes(ipAddress)) {
      return false;
    }
  }
  
  return true;
};

/**
 * Evaluate action conditions
 */
const evaluateActionConditions = (actionPolicy, req) => {
  const httpMethod = req.method;
  const action = actionPolicy.action;
  
  // Map HTTP methods to actions
  const methodToAction = {
    GET: 'READ',
    POST: 'CREATE',
    PUT: 'UPDATE',
    PATCH: 'UPDATE',
    DELETE: 'DELETE',
  };
  
  const requestAction = methodToAction[httpMethod];
  
  if (action && requestAction !== action) {
    return false;
  }
  
  return true;
};

module.exports = {
  abacMiddleware,
  evaluateABACPolicy,
};


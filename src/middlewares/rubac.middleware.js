const { createAuditLog } = require('../services/audit.service');

/**
 * RuBAC (Rule-Based Access Control) Middleware
 * Enforces custom business rules and policies
 */
const rubacMiddleware = (rules) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }
      
      // Evaluate each rule
      for (const rule of rules) {
        const result = await evaluateRule(rule, req);
        
        if (!result.allowed) {
          await createAuditLog({
            userId: req.user._id,
            username: req.user.username,
            action: 'RESOURCE_ACCESSED',
            resource: req.path,
            accessControlModel: 'RuBAC',
            status: 'DENIED',
            statusCode: 403,
            errorMessage: result.reason || 'Rule violation',
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
            isSuspicious: result.isSuspicious || false,
            riskLevel: result.riskLevel || 'MEDIUM',
          });
          
          return res.status(403).json({
            success: false,
            message: result.reason || 'Access denied: Rule violation',
            rule: rule.name,
          });
        }
      }
      
      // All rules passed
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error in RuBAC authorization',
        error: error.message,
      });
    }
  };
};

/**
 * Evaluate a single rule
 */
const evaluateRule = async (rule, req) => {
  try {
    switch (rule.type) {
      case 'TIME_BASED':
        return evaluateTimeRule(rule, req);
      
      case 'LOCATION_BASED':
        return evaluateLocationRule(rule, req);
      
      case 'RESOURCE_BASED':
        return evaluateResourceRule(rule, req);
      
      case 'CUSTOM':
        return await evaluateCustomRule(rule, req);
      
      default:
        return {
          allowed: false,
          reason: 'Unknown rule type',
        };
    }
  } catch (error) {
    return {
      allowed: false,
      reason: `Error evaluating rule: ${error.message}`,
    };
  }
};

/**
 * Evaluate time-based rule
 */
const evaluateTimeRule = (rule, req) => {
  const now = new Date();
  const currentDay = now.getDay(); // 0-6 (Sunday-Saturday)
  const currentHour = now.getHours();
  
  // Check allowed days
  if (rule.allowedDays && !rule.allowedDays.includes(currentDay)) {
    return {
      allowed: false,
      reason: `Access not allowed on ${getDayName(currentDay)}`,
    };
  }
  
  // Check allowed hours
  if (rule.allowedHours) {
    const { start, end } = rule.allowedHours;
    if (currentHour < start || currentHour >= end) {
      return {
        allowed: false,
        reason: `Access only allowed between ${start}:00 and ${end}:00`,
      };
    }
  }
  
  return { allowed: true };
};

/**
 * Evaluate location-based rule
 */
const evaluateLocationRule = (rule, req) => {
  const ipAddress = req.ip || req.connection.remoteAddress;
  
  // Check blocked IPs
  if (rule.blockedIPs && rule.blockedIPs.includes(ipAddress)) {
    return {
      allowed: false,
      reason: 'Access denied from this IP address',
      isSuspicious: true,
      riskLevel: 'HIGH',
    };
  }
  
  // Check allowed IPs (if specified)
  if (rule.allowedIPs && rule.allowedIPs.length > 0) {
    if (!rule.allowedIPs.includes(ipAddress)) {
      return {
        allowed: false,
        reason: 'Access denied: IP address not whitelisted',
        isSuspicious: true,
        riskLevel: 'MEDIUM',
      };
    }
  }
  
  return { allowed: true };
};

/**
 * Evaluate resource-based rule
 */
const evaluateResourceRule = (rule, req) => {
  const resourceId = req.params.id || req.body.id;
  const resourceType = req.path.split('/')[1];
  
  // Check if resource is in restricted list
  if (rule.restrictedResources) {
    const isRestricted = rule.restrictedResources.some(r => 
      r.id === resourceId || r.type === resourceType
    );
    
    if (isRestricted) {
      return {
        allowed: false,
        reason: 'Access to this resource is restricted',
        isSuspicious: true,
        riskLevel: 'HIGH',
      };
    }
  }
  
  return { allowed: true };
};

/**
 * Evaluate custom rule (user-defined function)
 */
const evaluateCustomRule = async (rule, req) => {
  if (typeof rule.evaluator === 'function') {
    try {
      const result = await rule.evaluator(req.user, req);
      return {
        allowed: result === true || (result && result.allowed),
        reason: result?.reason,
        isSuspicious: result?.isSuspicious,
        riskLevel: result?.riskLevel,
      };
    } catch (error) {
      return {
        allowed: false,
        reason: `Custom rule evaluation failed: ${error.message}`,
      };
    }
  }
  
  return {
    allowed: false,
    reason: 'Invalid custom rule evaluator',
  };
};

/**
 * Helper: Get day name
 */
const getDayName = (dayIndex) => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[dayIndex];
};

module.exports = {
  rubacMiddleware,
  evaluateRule,
};


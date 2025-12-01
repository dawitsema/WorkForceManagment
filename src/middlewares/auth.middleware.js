const { verifyAccessToken } = require('../utils/token.utils');
const User = require('../models/user.model');
const { createAuditLog } = require('../services/audit.service');

/**
 * Authenticate user via JWT token
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided. Authorization header must be: Bearer <token>',
      });
    }
    
    const token = authHeader.substring(7);
    
    // Verify token
    const decoded = verifyAccessToken(token);
    
    // Get user from database
    const user = await User.findById(decoded.userId)
      .populate('roles')
      .populate('permissions');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
      });
    }
    
    // Check if user is active
    if (!user.isActive) {
      await createAuditLog({
        userId: user._id,
        username: user.username,
        action: 'RESOURCE_ACCESSED',
        resource: req.path,
        status: 'DENIED',
        statusCode: 403,
        errorMessage: 'Account is inactive',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      
      return res.status(403).json({
        success: false,
        message: 'Account is inactive',
      });
    }
    
    // Check if account is locked
    if (user.isAccountLocked()) {
      await createAuditLog({
        userId: user._id,
        username: user.username,
        action: 'RESOURCE_ACCESSED',
        resource: req.path,
        status: 'DENIED',
        statusCode: 403,
        errorMessage: 'Account is locked',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      
      return res.status(403).json({
        success: false,
        message: 'Account is locked. Please try again later.',
      });
    }
    
    // Attach user to request
    req.user = user;
    req.token = token;
    
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: error.message || 'Invalid or expired token',
    });
  }
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.userId)
        .populate('roles')
        .populate('permissions');
      
      if (user && user.isActive && !user.isAccountLocked()) {
        req.user = user;
        req.token = token;
      }
    }
    
    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};

/**
 * Check if user is verified
 */
const requireVerification = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }
  
  if (!req.user.isVerified) {
    return res.status(403).json({
      success: false,
      message: 'Email verification required',
    });
  }
  
  next();
};

module.exports = {
  authenticate,
  optionalAuthenticate,
  requireVerification,
};


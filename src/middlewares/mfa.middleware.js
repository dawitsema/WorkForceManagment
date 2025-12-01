const speakeasy = require('speakeasy');
const User = require('../models/user.model');
const { createAuditLog } = require('../services/audit.service');

/**
 * Check if MFA is required for the user
 */
const requireMFA = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }
    
    const user = await User.findById(req.user._id).select('+mfaSecret +mfaEnabled');
    
    if (!user.mfaEnabled) {
      return res.status(403).json({
        success: false,
        message: 'Multi-factor authentication is not enabled for this account',
      });
    }
    
    // Check if MFA token is provided
    const mfaToken = req.headers['x-mfa-token'] || req.body.mfaToken;
    
    if (!mfaToken) {
      return res.status(403).json({
        success: false,
        message: 'MFA token required',
        requiresMFA: true,
      });
    }
    
    // Verify MFA token
    const verified = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token: mfaToken,
      window: 2, // Allow 2 time steps before/after
    });
    
    if (!verified) {
      await createAuditLog({
        userId: user._id,
        username: user.username,
        action: 'LOGIN_FAILED',
        status: 'FAILED',
        statusCode: 403,
        errorMessage: 'Invalid MFA token',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        isSuspicious: true,
        riskLevel: 'MEDIUM',
      });
      
      return res.status(403).json({
        success: false,
        message: 'Invalid MFA token',
      });
    }
    
    // MFA verified
    req.mfaVerified = true;
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error verifying MFA token',
      error: error.message,
    });
  }
};

/**
 * Optional MFA - only verify if MFA is enabled
 */
const optionalMFA = async (req, res, next) => {
  try {
    if (!req.user) {
      return next();
    }
    
    const user = await User.findById(req.user._id).select('+mfaSecret +mfaEnabled');
    
    if (user.mfaEnabled) {
      const mfaToken = req.headers['x-mfa-token'] || req.body.mfaToken;
      
      if (mfaToken) {
        const verified = speakeasy.totp.verify({
          secret: user.mfaSecret,
          encoding: 'base32',
          token: mfaToken,
          window: 2,
        });
        
        if (verified) {
          req.mfaVerified = true;
        }
      }
    }
    
    next();
  } catch (error) {
    next();
  }
};

module.exports = {
  requireMFA,
  optionalMFA,
};


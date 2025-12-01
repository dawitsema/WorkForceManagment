const User = require('../models/user.model');
const { generateTokenPair, verifyRefreshToken } = require('../utils/token.utils');
const { comparePassword, validatePasswordStrength } = require('../utils/password.utils');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');
const crypto = require('crypto');
const { createAuditLog } = require('./audit.service');
const authConfig = require('../config/auth');

/**
 * Register a new user
 */
const register = async (userData, captchaSessionId, captchaAnswer) => {
  try {
    // Validate password strength
    const passwordValidation = validatePasswordStrength(userData.password);
    if (!passwordValidation.isValid) {
      throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [
        { email: userData.email },
        { username: userData.username },
      ],
    });
    
    if (existingUser) {
      throw new Error('User with this email or username already exists');
    }
    
    // Create new user
    const user = new User({
      username: userData.username,
      email: userData.email,
      password: userData.password,
      firstName: userData.firstName,
      lastName: userData.lastName,
      attributes: userData.attributes || {},
    });
    
    await user.save();
    
    // Create audit log
    await createAuditLog({
      userId: user._id,
      username: user.username,
      action: 'RESOURCE_CREATED',
      resource: 'USER',
      resourceId: user._id,
      status: 'SUCCESS',
      statusCode: 201,
    });
    
    return {
      user: user.toJSON(),
      message: 'User registered successfully',
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Login user
 */
const login = async (emailOrUsername, password, ipAddress, userAgent) => {
  try {
    // Find user
    const user = await User.findOne({
      $or: [
        { email: emailOrUsername },
        { username: emailOrUsername },
      ],
    }).select('+password');
    
    if (!user) {
      await createAuditLog({
        username: emailOrUsername,
        action: 'LOGIN_FAILED',
        status: 'FAILED',
        statusCode: 401,
        errorMessage: 'Invalid credentials',
        ipAddress,
        userAgent,
        isSuspicious: true,
        riskLevel: 'MEDIUM',
      });
      
      throw new Error('Invalid email/username or password');
    }
    
    // Check if account is locked
    if (user.isAccountLocked()) {
      await createAuditLog({
        userId: user._id,
        username: user.username,
        action: 'LOGIN_FAILED',
        status: 'DENIED',
        statusCode: 403,
        errorMessage: 'Account is locked',
        ipAddress,
        userAgent,
        isSuspicious: true,
        riskLevel: 'HIGH',
      });
      
      throw new Error('Account is locked. Please try again later.');
    }
    
    // Check if account is active
    if (!user.isActive) {
      throw new Error('Account is inactive');
    }
    
    // Verify password
    const isPasswordValid = await comparePassword(password, user.password);
    
    if (!isPasswordValid) {
      // Increment login attempts
      await user.incLoginAttempts();
      
      await createAuditLog({
        userId: user._id,
        username: user.username,
        action: 'LOGIN_FAILED',
        status: 'FAILED',
        statusCode: 401,
        errorMessage: 'Invalid password',
        ipAddress,
        userAgent,
        isSuspicious: true,
        riskLevel: 'MEDIUM',
      });
      
      throw new Error('Invalid email/username or password');
    }
    
    // Reset login attempts on successful login
    await user.resetLoginAttempts();
    
    // Update last login
    user.lastLogin = new Date();
    await user.save();
    
    // Generate tokens
    const tokens = generateTokenPair({
      userId: user._id,
      username: user.username,
      email: user.email,
    });
    
    // Store refresh token
    user.refreshTokens.push({ token: tokens.refreshToken });
    await user.save();
    
    // Create audit log
    await createAuditLog({
      userId: user._id,
      username: user.username,
      action: 'LOGIN',
      status: 'SUCCESS',
      statusCode: 200,
      ipAddress,
      userAgent,
    });
    
    return {
      user: user.toJSON(),
      tokens,
      requiresMFA: user.mfaEnabled,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Refresh access token
 */
const refreshToken = async (refreshToken) => {
  try {
    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);
    
    // Find user
    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      throw new Error('Invalid refresh token');
    }
    
    // Check if refresh token exists in user's tokens
    const tokenExists = user.refreshTokens.some(
      token => token.token === refreshToken
    );
    
    if (!tokenExists) {
      throw new Error('Invalid refresh token');
    }
    
    // Generate new token pair
    const tokens = generateTokenPair({
      userId: user._id,
      username: user.username,
      email: user.email,
    });
    
    // Remove old refresh token and add new one
    user.refreshTokens = user.refreshTokens.filter(
      token => token.token !== refreshToken
    );
    user.refreshTokens.push({ token: tokens.refreshToken });
    await user.save();
    
    return tokens;
  } catch (error) {
    throw error;
  }
};

/**
 * Setup MFA for user
 */
const setupMFA = async (userId) => {
  try {
    const user = await User.findById(userId).select('+mfaSecret');
    if (!user) {
      throw new Error('User not found');
    }
    
    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `${authConfig.mfa.issuer} (${user.email})`,
      issuer: authConfig.mfa.issuer,
    });
    
    // Generate QR code
    const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);
    
    // Store secret temporarily (user needs to verify before enabling)
    user.mfaSecret = secret.base32;
    await user.save();
    
    return {
      secret: secret.base32,
      qrCode: qrCodeUrl,
      manualEntryKey: secret.base32,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Verify and enable MFA
 */
const verifyAndEnableMFA = async (userId, token) => {
  try {
    const user = await User.findById(userId).select('+mfaSecret');
    if (!user || !user.mfaSecret) {
      throw new Error('MFA setup not initiated');
    }
    
    // Verify token
    const verified = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token,
      window: 2,
    });
    
    if (!verified) {
      throw new Error('Invalid MFA token');
    }
    
    // Enable MFA
    user.mfaEnabled = true;
    
    // Generate backup codes
    const backupCodes = [];
    for (let i = 0; i < 10; i++) {
      backupCodes.push(Math.random().toString(36).substring(2, 10).toUpperCase());
    }
    user.mfaBackupCodes = backupCodes.map(code => 
      crypto.createHash('sha256').update(code).digest('hex')
    );
    
    await user.save();
    
    await createAuditLog({
      userId: user._id,
      username: user.username,
      action: 'MFA_ENABLED',
      status: 'SUCCESS',
      statusCode: 200,
    });
    
    return {
      backupCodes: backupCodes, // Return plain codes only once
      message: 'MFA enabled successfully',
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Disable MFA
 */
const disableMFA = async (userId, password) => {
  try {
    const user = await User.findById(userId).select('+password +mfaSecret');
    if (!user) {
      throw new Error('User not found');
    }
    
    // Verify password
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      throw new Error('Invalid password');
    }
    
    // Disable MFA
    user.mfaEnabled = false;
    user.mfaSecret = undefined;
    user.mfaBackupCodes = [];
    await user.save();
    
    await createAuditLog({
      userId: user._id,
      username: user.username,
      action: 'MFA_DISABLED',
      status: 'SUCCESS',
      statusCode: 200,
    });
    
    return { message: 'MFA disabled successfully' };
  } catch (error) {
    throw error;
  }
};

/**
 * Change password
 */
const changePassword = async (userId, currentPassword, newPassword) => {
  try {
    const user = await User.findById(userId).select('+password');
    if (!user) {
      throw new Error('User not found');
    }
    
    // Verify current password
    const isPasswordValid = await comparePassword(currentPassword, user.password);
    if (!isPasswordValid) {
      throw new Error('Current password is incorrect');
    }
    
    // Validate new password
    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }
    
    // Update password
    user.password = newPassword;
    user.lastPasswordChange = new Date();
    await user.save();
    
    await createAuditLog({
      userId: user._id,
      username: user.username,
      action: 'PASSWORD_CHANGE',
      status: 'SUCCESS',
      statusCode: 200,
    });
    
    return { message: 'Password changed successfully' };
  } catch (error) {
    throw error;
  }
};

module.exports = {
  register,
  login,
  refreshToken,
  setupMFA,
  verifyAndEnableMFA,
  disableMFA,
  changePassword,
};


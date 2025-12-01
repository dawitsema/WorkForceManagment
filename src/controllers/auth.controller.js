const authService = require('../services/auth.service');
const { generateCaptcha, verifyCaptcha } = require('../utils/captcha.utils');
const { asyncHandler } = require('../middlewares/error.middleware');

/**
 * Register new user
 */
const register = asyncHandler(async (req, res) => {
  const { username, email, password, firstName, lastName, attributes, captchaSessionId, captchaAnswer } = req.body;
  
  // Verify captcha
  if (captchaSessionId && captchaAnswer) {
    const captchaResult = verifyCaptcha(captchaSessionId, captchaAnswer);
    if (!captchaResult.isValid) {
      return res.status(400).json({
        success: false,
        message: captchaResult.error,
      });
    }
  }
  
  const result = await authService.register({
    username,
    email,
    password,
    firstName,
    lastName,
    attributes,
  }, captchaSessionId, captchaAnswer);
  
  res.status(201).json({
    success: true,
    data: result,
  });
});

/**
 * Login user
 */
const login = asyncHandler(async (req, res) => {
  const { emailOrUsername, password } = req.body;
  const ipAddress = req.ip || req.connection.remoteAddress;
  const userAgent = req.get('user-agent');
  
  const result = await authService.login(emailOrUsername, password, ipAddress, userAgent);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Refresh access token
 */
const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  
  if (!refreshToken) {
    return res.status(400).json({
      success: false,
      message: 'Refresh token is required',
    });
  }
  
  const tokens = await authService.refreshToken(refreshToken);
  
  res.status(200).json({
    success: true,
    data: tokens,
  });
});

/**
 * Logout user
 */
const logout = asyncHandler(async (req, res) => {
  // In a more complete implementation, you would invalidate the refresh token
  // For now, we'll just return success
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * Get captcha
 */
const getCaptcha = asyncHandler(async (req, res) => {
  const captcha = generateCaptcha();
  
  res.status(200).json({
    success: true,
    data: {
      sessionId: captcha.sessionId,
      image: captcha.image,
    },
  });
});

/**
 * Setup MFA
 */
const setupMFA = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  
  const result = await authService.setupMFA(userId);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Verify and enable MFA
 */
const verifyMFA = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { token } = req.body;
  
  if (!token) {
    return res.status(400).json({
      success: false,
      message: 'MFA token is required',
    });
  }
  
  const result = await authService.verifyAndEnableMFA(userId, token);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Disable MFA
 */
const disableMFA = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { password } = req.body;
  
  if (!password) {
    return res.status(400).json({
      success: false,
      message: 'Password is required to disable MFA',
    });
  }
  
  const result = await authService.disableMFA(userId, password);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Change password
 */
const changePassword = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { currentPassword, newPassword } = req.body;
  
  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Current password and new password are required',
    });
  }
  
  const result = await authService.changePassword(userId, currentPassword, newPassword);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  getCaptcha,
  setupMFA,
  verifyMFA,
  disableMFA,
  changePassword,
};


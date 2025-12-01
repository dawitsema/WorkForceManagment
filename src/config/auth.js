module.exports = {
  jwt: {
    secret: process.env.JWT_SECRET || 'default-secret-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  bcrypt: {
    rounds: parseInt(process.env.BCRYPT_ROUNDS) || 12,
  },
  mfa: {
    issuer: process.env.MFA_ISSUER || 'Enterprise Access Control',
    otpWindow: parseInt(process.env.OTP_WINDOW) || 1,
  },
  accountLockout: {
    maxAttempts: parseInt(process.env.MAX_LOGIN_ATTEMPTS) || 5,
    duration: parseInt(process.env.LOCKOUT_DURATION) || 30,
    durationUnit: process.env.LOCKOUT_DURATION_UNIT || 'minutes',
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  },
  captcha: {
    expiry: parseInt(process.env.CAPTCHA_EXPIRY) || 300, // 5 minutes
  },
};


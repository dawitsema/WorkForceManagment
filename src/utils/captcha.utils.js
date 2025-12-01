const svgCaptcha = require('svg-captcha');
const crypto = require('crypto');
const authConfig = require('../config/auth');

// In-memory store for captcha sessions (in production, use Redis)
const captchaStore = new Map();

/**
 * Generate a new captcha
 */
const generateCaptcha = () => {
  const captcha = svgCaptcha.create({
    size: 5,
    noise: 3,
    color: true,
    background: '#f0f0f0',
    width: 200,
    height: 50,
    fontSize: 50,
    charPreset: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  });
  
  // Generate a unique session ID
  const sessionId = crypto.randomBytes(16).toString('hex');
  
  // Store the answer (case-insensitive)
  const answer = captcha.text.toLowerCase();
  captchaStore.set(sessionId, {
    answer,
    createdAt: Date.now(),
    expiresAt: Date.now() + (authConfig.captcha.expiry * 1000),
  });
  
  return {
    sessionId,
    image: captcha.data,
  };
};

/**
 * Verify captcha
 */
const verifyCaptcha = (sessionId, userAnswer) => {
  const stored = captchaStore.get(sessionId);
  
  if (!stored) {
    return {
      isValid: false,
      error: 'Invalid or expired captcha session',
    };
  }
  
  // Check if expired
  if (Date.now() > stored.expiresAt) {
    captchaStore.delete(sessionId);
    return {
      isValid: false,
      error: 'Captcha expired',
    };
  }
  
  // Verify answer (case-insensitive)
  const isValid = stored.answer === userAnswer.toLowerCase();
  
  // Delete after verification (one-time use)
  captchaStore.delete(sessionId);
  
  return {
    isValid,
    error: isValid ? null : 'Invalid captcha answer',
  };
};

/**
 * Clean up expired captchas (should be called periodically)
 */
const cleanupExpiredCaptchas = () => {
  const now = Date.now();
  for (const [sessionId, data] of captchaStore.entries()) {
    if (now > data.expiresAt) {
      captchaStore.delete(sessionId);
    }
  }
};

// Cleanup every 5 minutes
setInterval(cleanupExpiredCaptchas, 5 * 60 * 1000);

module.exports = {
  generateCaptcha,
  verifyCaptcha,
  cleanupExpiredCaptchas,
};


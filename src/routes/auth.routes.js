const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate, requireVerification } = require('../middlewares/auth.middleware');
const { requireMFA } = require('../middlewares/mfa.middleware');

// Public routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);
router.get('/captcha', authController.getCaptcha);

// Protected routes
router.post('/logout', authenticate, authController.logout);
router.post('/change-password', authenticate, requireVerification, authController.changePassword);

// MFA routes
router.post('/mfa/setup', authenticate, requireVerification, authController.setupMFA);
router.post('/mfa/verify', authenticate, requireVerification, authController.verifyMFA);
router.post('/mfa/disable', authenticate, requireVerification, requireMFA, authController.disableMFA);

module.exports = router;


const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate, requireVerification } = require('../middlewares/auth.middleware');
const { rbacMiddleware } = require('../middlewares/rbac.middleware');

// User profile routes
router.get('/profile', authenticate, requireVerification, userController.getProfile);
router.put('/profile', authenticate, requireVerification, userController.updateProfile);

// Admin routes - require ADMIN role
router.get(
  '/',
  authenticate,
  requireVerification,
  rbacMiddleware({ roles: ['ADMIN'] }),
  userController.getUsers
);

router.get(
  '/:id',
  authenticate,
  requireVerification,
  rbacMiddleware({ roles: ['ADMIN'] }),
  userController.getUserById
);

router.put(
  '/:id',
  authenticate,
  requireVerification,
  rbacMiddleware({ roles: ['ADMIN'] }),
  userController.updateUser
);

router.delete(
  '/:id',
  authenticate,
  requireVerification,
  rbacMiddleware({ roles: ['ADMIN'] }),
  userController.deleteUser
);

module.exports = router;


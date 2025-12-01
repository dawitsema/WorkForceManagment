const express = require('express');
const router = express.Router();
const accessController = require('../controllers/access.controller');
const auditController = require('../controllers/audit.controller');
const backupController = require('../controllers/backup.controller');
const { authenticate, requireVerification } = require('../middlewares/auth.middleware');
const { rbacMiddleware } = require('../middlewares/rbac.middleware');
const { macMiddleware } = require('../middlewares/mac.middleware');

// All admin routes require authentication and ADMIN role
router.use(authenticate);
router.use(requireVerification);
router.use(rbacMiddleware({ roles: ['ADMIN'] }));

// Access control routes
router.post('/access/assign-role', accessController.assignRole);
router.post('/access/revoke-role', accessController.revokeRole);
router.post('/access/grant-permission', accessController.grantPermission);
router.post('/access/revoke-permission', accessController.revokePermission);
router.post('/access/update-security-level', accessController.updateSecurityLevel);
router.post('/access/update-user-attributes', accessController.updateUserAttributes);
router.get('/access/roles', accessController.getRoles);
router.get('/access/permissions', accessController.getPermissions);

// Audit routes
router.get('/audit/logs', auditController.getAuditLogs);
router.get('/audit/statistics', auditController.getAuditStatistics);

// Backup routes - require high security level
router.post('/backup/create', macMiddleware('CONFIDENTIAL'), backupController.createBackup);
router.post('/backup/restore', macMiddleware('SECRET'), backupController.restoreBackup);
router.get('/backup/list', backupController.listBackups);

module.exports = router;


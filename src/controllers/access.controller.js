const accessService = require('../services/access.service');
const Role = require('../models/role.model');
const Permission = require('../models/permission.model');
const { asyncHandler } = require('../middlewares/error.middleware');

/**
 * Assign role to user
 */
const assignRole = asyncHandler(async (req, res) => {
  const { userId, roleId } = req.body;
  const assignedBy = req.user._id;
  
  if (!userId || !roleId) {
    return res.status(400).json({
      success: false,
      message: 'User ID and Role ID are required',
    });
  }
  
  const result = await accessService.assignRole(userId, roleId, assignedBy);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Revoke role from user
 */
const revokeRole = asyncHandler(async (req, res) => {
  const { userId, roleId } = req.body;
  const revokedBy = req.user._id;
  
  if (!userId || !roleId) {
    return res.status(400).json({
      success: false,
      message: 'User ID and Role ID are required',
    });
  }
  
  const result = await accessService.revokeRole(userId, roleId, revokedBy);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Grant permission to user
 */
const grantPermission = asyncHandler(async (req, res) => {
  const { userId, permissionId } = req.body;
  const grantedBy = req.user._id;
  
  if (!userId || !permissionId) {
    return res.status(400).json({
      success: false,
      message: 'User ID and Permission ID are required',
    });
  }
  
  const result = await accessService.grantPermission(userId, permissionId, grantedBy);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Revoke permission from user
 */
const revokePermission = asyncHandler(async (req, res) => {
  const { userId, permissionId } = req.body;
  const revokedBy = req.user._id;
  
  if (!userId || !permissionId) {
    return res.status(400).json({
      success: false,
      message: 'User ID and Permission ID are required',
    });
  }
  
  const result = await accessService.revokePermission(userId, permissionId, revokedBy);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Update user security level
 */
const updateSecurityLevel = asyncHandler(async (req, res) => {
  const { userId, securityLevel } = req.body;
  const updatedBy = req.user._id;
  
  if (!userId || !securityLevel) {
    return res.status(400).json({
      success: false,
      message: 'User ID and Security Level are required',
    });
  }
  
  const result = await accessService.updateSecurityLevel(userId, securityLevel, updatedBy);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Update user attributes
 */
const updateUserAttributes = asyncHandler(async (req, res) => {
  const { userId, attributes } = req.body;
  const updatedBy = req.user._id;
  
  if (!userId || !attributes) {
    return res.status(400).json({
      success: false,
      message: 'User ID and Attributes are required',
    });
  }
  
  const result = await accessService.updateUserAttributes(userId, attributes, updatedBy);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Get all roles
 */
const getRoles = asyncHandler(async (req, res) => {
  const roles = await Role.find({ isActive: true })
    .populate('permissions')
    .sort({ name: 1 });
  
  res.status(200).json({
    success: true,
    data: roles,
  });
});

/**
 * Get all permissions
 */
const getPermissions = asyncHandler(async (req, res) => {
  const permissions = await Permission.find({ isActive: true })
    .sort({ resource: 1, action: 1 });
  
  res.status(200).json({
    success: true,
    data: permissions,
  });
});

module.exports = {
  assignRole,
  revokeRole,
  grantPermission,
  revokePermission,
  updateSecurityLevel,
  updateUserAttributes,
  getRoles,
  getPermissions,
};


const User = require('../models/user.model');
const Role = require('../models/role.model');
const Permission = require('../models/permission.model');
const { createAuditLog } = require('./audit.service');
const { logger } = require('../middlewares/logging.middleware');

/**
 * Assign role to user
 */
const assignRole = async (userId, roleId, assignedBy) => {
  try {
    const user = await User.findById(userId).populate('roles');
    const role = await Role.findById(roleId);
    
    if (!user) {
      throw new Error('User not found');
    }
    
    if (!role) {
      throw new Error('Role not found');
    }
    
    // Check if user already has this role
    const hasRole = user.roles.some(r => r._id.toString() === roleId);
    if (hasRole) {
      throw new Error('User already has this role');
    }
    
    // Add role to user
    user.roles.push(roleId);
    await user.save();
    
    await createAuditLog({
      userId: assignedBy,
      username: assignedBy ? (await User.findById(assignedBy))?.username : 'SYSTEM',
      action: 'ROLE_ASSIGNED',
      resource: 'ROLE',
      resourceId: roleId,
      status: 'SUCCESS',
      statusCode: 200,
      requestData: { targetUserId: userId, roleId },
    });
    
    return {
      message: 'Role assigned successfully',
      user: user.toJSON(),
    };
  } catch (error) {
    logger.error('Failed to assign role', { error: error.message });
    throw error;
  }
};

/**
 * Revoke role from user
 */
const revokeRole = async (userId, roleId, revokedBy) => {
  try {
    const user = await User.findById(userId);
    
    if (!user) {
      throw new Error('User not found');
    }
    
    // Remove role from user
    user.roles = user.roles.filter(r => r.toString() !== roleId);
    await user.save();
    
    await createAuditLog({
      userId: revokedBy,
      username: revokedBy ? (await User.findById(revokedBy))?.username : 'SYSTEM',
      action: 'ROLE_REVOKED',
      resource: 'ROLE',
      resourceId: roleId,
      status: 'SUCCESS',
      statusCode: 200,
      requestData: { targetUserId: userId, roleId },
    });
    
    return {
      message: 'Role revoked successfully',
      user: user.toJSON(),
    };
  } catch (error) {
    logger.error('Failed to revoke role', { error: error.message });
    throw error;
  }
};

/**
 * Grant permission to user
 */
const grantPermission = async (userId, permissionId, grantedBy) => {
  try {
    const user = await User.findById(userId);
    const permission = await Permission.findById(permissionId);
    
    if (!user) {
      throw new Error('User not found');
    }
    
    if (!permission) {
      throw new Error('Permission not found');
    }
    
    // Check if user already has this permission
    const hasPermission = user.permissions.some(p => p.toString() === permissionId);
    if (hasPermission) {
      throw new Error('User already has this permission');
    }
    
    // Add permission to user
    user.permissions.push(permissionId);
    await user.save();
    
    await createAuditLog({
      userId: grantedBy,
      username: grantedBy ? (await User.findById(grantedBy))?.username : 'SYSTEM',
      action: 'PERMISSION_GRANTED',
      resource: 'PERMISSION',
      resourceId: permissionId,
      status: 'SUCCESS',
      statusCode: 200,
      requestData: { targetUserId: userId, permissionId },
    });
    
    return {
      message: 'Permission granted successfully',
      user: user.toJSON(),
    };
  } catch (error) {
    logger.error('Failed to grant permission', { error: error.message });
    throw error;
  }
};

/**
 * Revoke permission from user
 */
const revokePermission = async (userId, permissionId, revokedBy) => {
  try {
    const user = await User.findById(userId);
    
    if (!user) {
      throw new Error('User not found');
    }
    
    // Remove permission from user
    user.permissions = user.permissions.filter(p => p.toString() !== permissionId);
    await user.save();
    
    await createAuditLog({
      userId: revokedBy,
      username: revokedBy ? (await User.findById(revokedBy))?.username : 'SYSTEM',
      action: 'PERMISSION_REVOKED',
      resource: 'PERMISSION',
      resourceId: permissionId,
      status: 'SUCCESS',
      statusCode: 200,
      requestData: { targetUserId: userId, permissionId },
    });
    
    return {
      message: 'Permission revoked successfully',
      user: user.toJSON(),
    };
  } catch (error) {
    logger.error('Failed to revoke permission', { error: error.message });
    throw error;
  }
};

/**
 * Update user security level (MAC)
 */
const updateSecurityLevel = async (userId, securityLevel, updatedBy) => {
  try {
    const validLevels = ['PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'SECRET', 'TOP_SECRET'];
    if (!validLevels.includes(securityLevel)) {
      throw new Error('Invalid security level');
    }
    
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    user.securityLevel = securityLevel;
    await user.save();
    
    await createAuditLog({
      userId: updatedBy,
      username: updatedBy ? (await User.findById(updatedBy))?.username : 'SYSTEM',
      action: 'CONFIGURATION_CHANGED',
      resource: 'USER',
      resourceId: userId,
      status: 'SUCCESS',
      statusCode: 200,
      requestData: { targetUserId: userId, securityLevel },
      isSuspicious: true,
      riskLevel: 'HIGH',
    });
    
    return {
      message: 'Security level updated successfully',
      user: user.toJSON(),
    };
  } catch (error) {
    logger.error('Failed to update security level', { error: error.message });
    throw error;
  }
};

/**
 * Update user attributes (ABAC)
 */
const updateUserAttributes = async (userId, attributes, updatedBy) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    user.attributes = {
      ...user.attributes,
      ...attributes,
    };
    await user.save();
    
    await createAuditLog({
      userId: updatedBy,
      username: updatedBy ? (await User.findById(updatedBy))?.username : 'SYSTEM',
      action: 'CONFIGURATION_CHANGED',
      resource: 'USER',
      resourceId: userId,
      status: 'SUCCESS',
      statusCode: 200,
      requestData: { targetUserId: userId, attributes },
    });
    
    return {
      message: 'User attributes updated successfully',
      user: user.toJSON(),
    };
  } catch (error) {
    logger.error('Failed to update user attributes', { error: error.message });
    throw error;
  }
};

module.exports = {
  assignRole,
  revokeRole,
  grantPermission,
  revokePermission,
  updateSecurityLevel,
  updateUserAttributes,
};


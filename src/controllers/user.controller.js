const User = require('../models/user.model');
const { asyncHandler } = require('../middlewares/error.middleware');

/**
 * Get current user profile
 */
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('roles')
    .populate('permissions')
    .select('-password -mfaSecret -mfaBackupCodes -refreshTokens');
  
  res.status(200).json({
    success: true,
    data: user,
  });
});

/**
 * Update user profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, attributes } = req.body;
  const userId = req.user._id;
  
  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }
  
  if (firstName) user.firstName = firstName;
  if (lastName) user.lastName = lastName;
  if (attributes) {
    user.attributes = {
      ...user.attributes,
      ...attributes,
    };
  }
  
  await user.save();
  
  res.status(200).json({
    success: true,
    data: user.toJSON(),
  });
});

/**
 * Get all users (admin only)
 */
const getUsers = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search,
    role,
    isActive,
  } = req.query;
  
  const query = {};
  
  if (search) {
    query.$or = [
      { username: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
    ];
  }
  
  if (isActive !== undefined) {
    query.isActive = isActive === 'true';
  }
  
  const skip = (parseInt(page) - 1) * parseInt(limit);
  
  let usersQuery = User.find(query)
    .populate('roles')
    .populate('permissions')
    .select('-password -mfaSecret -mfaBackupCodes -refreshTokens')
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });
  
  if (role) {
    usersQuery = usersQuery.where('roles').in([role]);
  }
  
  const [users, total] = await Promise.all([
    usersQuery.exec(),
    User.countDocuments(query),
  ]);
  
  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    },
  });
});

/**
 * Get user by ID
 */
const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const user = await User.findById(id)
    .populate('roles')
    .populate('permissions')
    .select('-password -mfaSecret -mfaBackupCodes -refreshTokens');
  
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }
  
  res.status(200).json({
    success: true,
    data: user,
  });
});

/**
 * Update user (admin only)
 */
const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { firstName, lastName, isActive, securityLevel, attributes } = req.body;
  
  const user = await User.findById(id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }
  
  if (firstName) user.firstName = firstName;
  if (lastName) user.lastName = lastName;
  if (isActive !== undefined) user.isActive = isActive;
  if (securityLevel) user.securityLevel = securityLevel;
  if (attributes) {
    user.attributes = {
      ...user.attributes,
      ...attributes,
    };
  }
  
  await user.save();
  
  res.status(200).json({
    success: true,
    data: user.toJSON(),
  });
});

/**
 * Delete user (admin only)
 */
const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const user = await User.findById(id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }
  
  // Soft delete - set isActive to false
  user.isActive = false;
  await user.save();
  
  res.status(200).json({
    success: true,
    message: 'User deactivated successfully',
  });
});

module.exports = {
  getProfile,
  updateProfile,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
};


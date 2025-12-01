const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Role name is required'],
    unique: true,
    trim: true,
    uppercase: true,
  },
  description: {
    type: String,
    trim: true,
  },
  permissions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Permission',
  }],
  // RBAC hierarchy
  parentRole: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
  },
  // MAC security level for this role
  minSecurityLevel: {
    type: String,
    enum: ['PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'SECRET', 'TOP_SECRET'],
    default: 'PUBLIC',
  },
  // ABAC attributes required for this role
  requiredAttributes: {
    department: [String],
    location: [String],
    minClearanceLevel: Number,
    jobTitles: [String],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  isSystemRole: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

// Indexes
roleSchema.index({ name: 1 });
roleSchema.index({ isActive: 1 });

// Method to check if role has permission
roleSchema.methods.hasPermission = function(permissionId) {
  return this.permissions.some(
    perm => perm.toString() === permissionId.toString()
  );
};

// Method to add permission
roleSchema.methods.addPermission = function(permissionId) {
  if (!this.permissions.includes(permissionId)) {
    this.permissions.push(permissionId);
  }
  return this.save();
};

// Method to remove permission
roleSchema.methods.removePermission = function(permissionId) {
  this.permissions = this.permissions.filter(
    perm => perm.toString() !== permissionId.toString()
  );
  return this.save();
};

module.exports = mongoose.model('Role', roleSchema);


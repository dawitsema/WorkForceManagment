const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Permission name is required'],
    unique: true,
    trim: true,
    uppercase: true,
  },
  resource: {
    type: String,
    required: [true, 'Resource is required'],
    trim: true,
  },
  action: {
    type: String,
    required: [true, 'Action is required'],
    enum: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'EXECUTE', 'MANAGE'],
    uppercase: true,
  },
  description: {
    type: String,
    trim: true,
  },
  // ABAC conditions
  conditions: {
    timeRestrictions: {
      allowedDays: [Number], // 0-6 (Sunday-Saturday)
      allowedHours: {
        start: Number, // 0-23
        end: Number, // 0-23
      },
    },
    locationRestrictions: {
      allowedIPs: [String],
      allowedCountries: [String],
      blockedIPs: [String],
    },
    attributeConditions: mongoose.Schema.Types.Mixed,
  },
  // MAC security level required
  requiredSecurityLevel: {
    type: String,
    enum: ['PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'SECRET', 'TOP_SECRET'],
    default: 'PUBLIC',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

// Indexes
permissionSchema.index({ resource: 1, action: 1 });
permissionSchema.index({ name: 1 });
permissionSchema.index({ isActive: 1 });

// Virtual for permission string (e.g., "USER:READ")
permissionSchema.virtual('permissionString').get(function() {
  return `${this.resource}:${this.action}`;
});

// Method to check if permission matches resource and action
permissionSchema.methods.matches = function(resource, action) {
  return this.resource === resource && this.action === action;
};

module.exports = mongoose.model('Permission', permissionSchema);


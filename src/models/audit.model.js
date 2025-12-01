const mongoose = require('mongoose');
const crypto = require('crypto');

const auditSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  username: {
    type: String,
    required: true,
  },
  action: {
    type: String,
    required: true,
    enum: [
      'LOGIN',
      'LOGOUT',
      'LOGIN_FAILED',
      'PASSWORD_CHANGE',
      'PASSWORD_RESET',
      'MFA_ENABLED',
      'MFA_DISABLED',
      'ACCOUNT_LOCKED',
      'ACCOUNT_UNLOCKED',
      'ROLE_ASSIGNED',
      'ROLE_REVOKED',
      'PERMISSION_GRANTED',
      'PERMISSION_REVOKED',
      'RESOURCE_ACCESSED',
      'RESOURCE_CREATED',
      'RESOURCE_UPDATED',
      'RESOURCE_DELETED',
      'CONFIGURATION_CHANGED',
      'SECURITY_ALERT',
      'BACKUP_CREATED',
      'BACKUP_RESTORED',
      'OTHER',
    ],
  },
  resource: {
    type: String,
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
  },
  // Access control model used
  accessControlModel: {
    type: String,
    enum: ['MAC', 'DAC', 'RBAC', 'RuBAC', 'ABAC', 'NONE'],
  },
  // Request details
  ipAddress: {
    type: String,
  },
  userAgent: {
    type: String,
  },
  location: {
    country: String,
    city: String,
    coordinates: {
      lat: Number,
      lng: Number,
    },
  },
  // Request/Response data (encrypted)
  requestData: {
    type: String, // Encrypted JSON string
  },
  responseData: {
    type: String, // Encrypted JSON string
  },
  // Status
  status: {
    type: String,
    enum: ['SUCCESS', 'FAILED', 'DENIED', 'PENDING'],
    default: 'SUCCESS',
  },
  statusCode: {
    type: Number,
  },
  errorMessage: {
    type: String,
  },
  // Security flags
  isSuspicious: {
    type: Boolean,
    default: false,
  },
  riskLevel: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    default: 'LOW',
  },
  // Alert sent
  alertSent: {
    type: Boolean,
    default: false,
  },
  alertSentAt: {
    type: Date,
  },
  // Encrypted hash for integrity
  integrityHash: {
    type: String,
  },
}, {
  timestamps: true,
});

// Indexes
auditSchema.index({ userId: 1, createdAt: -1 });
auditSchema.index({ action: 1, createdAt: -1 });
auditSchema.index({ status: 1, createdAt: -1 });
auditSchema.index({ isSuspicious: 1, createdAt: -1 });
auditSchema.index({ riskLevel: 1, createdAt: -1 });
auditSchema.index({ createdAt: -1 });
auditSchema.index({ ipAddress: 1, createdAt: -1 });

// Encrypt sensitive data before saving
auditSchema.pre('save', function(next) {
  const encryptionKey = process.env.AUDIT_ENCRYPTION_KEY || 'default-key-32-chars-long!!';
  const algorithm = 'aes-256-cbc';
  
  // Create a key from the encryption key (32 bytes for AES-256)
  const key = crypto.scryptSync(encryptionKey, 'salt', 32);
  
  // Encrypt request and response data
  if (this.requestData && typeof this.requestData === 'object') {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(JSON.stringify(this.requestData), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    // Store IV with encrypted data (IV can be public)
    this.requestData = iv.toString('hex') + ':' + encrypted;
  }
  
  if (this.responseData && typeof this.responseData === 'object') {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(JSON.stringify(this.responseData), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    // Store IV with encrypted data
    this.responseData = iv.toString('hex') + ':' + encrypted;
  }
  
  // Generate integrity hash
  const hashData = {
    userId: this.userId,
    action: this.action,
    resource: this.resource,
    timestamp: this.createdAt || new Date(),
  };
  this.integrityHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(hashData))
    .digest('hex');
  
  next();
});

// Method to decrypt data
auditSchema.methods.decryptData = function(dataType) {
  const encryptionKey = process.env.AUDIT_ENCRYPTION_KEY || 'default-key-32-chars-long!!';
  const algorithm = 'aes-256-cbc';
  
  const encryptedData = dataType === 'request' ? this.requestData : this.responseData;
  if (!encryptedData || typeof encryptedData !== 'string') {
    return null;
  }
  
  try {
    // Extract IV and encrypted data
    const parts = encryptedData.split(':');
    if (parts.length !== 2) {
      return null;
    }
    
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    
    // Create key from encryption key
    const key = crypto.scryptSync(encryptionKey, 'salt', 32);
    
    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return JSON.parse(decrypted);
  } catch (error) {
    return null;
  }
};

module.exports = mongoose.model('Audit', auditSchema);


const Audit = require('../models/audit.model');
const { logger } = require('../middlewares/logging.middleware');

/**
 * Create an audit log entry
 */
const createAuditLog = async (auditData) => {
  try {
    const audit = new Audit({
      userId: auditData.userId,
      username: auditData.username,
      action: auditData.action,
      resource: auditData.resource,
      resourceId: auditData.resourceId,
      accessControlModel: auditData.accessControlModel,
      ipAddress: auditData.ipAddress,
      userAgent: auditData.userAgent,
      location: auditData.location,
      requestData: auditData.requestData,
      responseData: auditData.responseData,
      status: auditData.status || 'SUCCESS',
      statusCode: auditData.statusCode,
      errorMessage: auditData.errorMessage,
      isSuspicious: auditData.isSuspicious || false,
      riskLevel: auditData.riskLevel || 'LOW',
    });
    
    await audit.save();
    
    // Check if alert should be sent
    if (audit.isSuspicious || audit.riskLevel === 'HIGH' || audit.riskLevel === 'CRITICAL') {
      await sendSecurityAlert(audit);
    }
    
    return audit;
  } catch (error) {
    logger.error('Failed to create audit log', { error: error.message, auditData });
    throw error;
  }
};

/**
 * Send security alert for suspicious activities
 */
const sendSecurityAlert = async (audit) => {
  try {
    // Mark alert as sent
    audit.alertSent = true;
    audit.alertSentAt = new Date();
    await audit.save();
    
    // In production, send email/SMS notification
    const alertEmail = process.env.AUDIT_ALERT_EMAIL;
    if (alertEmail) {
      logger.warn('Security alert triggered', {
        auditId: audit._id,
        action: audit.action,
        username: audit.username,
        riskLevel: audit.riskLevel,
        ipAddress: audit.ipAddress,
        // In production, send email here
      });
    }
  } catch (error) {
    logger.error('Failed to send security alert', { error: error.message });
  }
};

/**
 * Get audit logs with filters
 */
const getAuditLogs = async (filters = {}, options = {}) => {
  try {
    const {
      page = 1,
      limit = 50,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = options;
    
    const query = {};
    
    if (filters.userId) {
      query.userId = filters.userId;
    }
    
    if (filters.username) {
      query.username = { $regex: filters.username, $options: 'i' };
    }
    
    if (filters.action) {
      query.action = filters.action;
    }
    
    if (filters.status) {
      query.status = filters.status;
    }
    
    if (filters.isSuspicious !== undefined) {
      query.isSuspicious = filters.isSuspicious;
    }
    
    if (filters.riskLevel) {
      query.riskLevel = filters.riskLevel;
    }
    
    if (filters.startDate || filters.endDate) {
      query.createdAt = {};
      if (filters.startDate) {
        query.createdAt.$gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        query.createdAt.$lte = new Date(filters.endDate);
      }
    }
    
    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };
    
    const [audits, total] = await Promise.all([
      Audit.find(query)
        .populate('userId', 'username email')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Audit.countDocuments(query),
    ]);
    
    return {
      audits,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    logger.error('Failed to get audit logs', { error: error.message });
    throw error;
  }
};

/**
 * Get audit statistics
 */
const getAuditStatistics = async (filters = {}) => {
  try {
    const query = {};
    
    if (filters.startDate || filters.endDate) {
      query.createdAt = {};
      if (filters.startDate) {
        query.createdAt.$gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        query.createdAt.$lte = new Date(filters.endDate);
      }
    }
    
    const stats = await Audit.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          success: {
            $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, 1, 0] },
          },
          failed: {
            $sum: { $cond: [{ $eq: ['$status', 'FAILED'] }, 1, 0] },
          },
          denied: {
            $sum: { $cond: [{ $eq: ['$status', 'DENIED'] }, 1, 0] },
          },
          suspicious: {
            $sum: { $cond: ['$isSuspicious', 1, 0] },
          },
          highRisk: {
            $sum: { $cond: [{ $eq: ['$riskLevel', 'HIGH'] }, 1, 0] },
          },
          criticalRisk: {
            $sum: { $cond: [{ $eq: ['$riskLevel', 'CRITICAL'] }, 1, 0] },
          },
        },
      },
    ]);
    
    return stats[0] || {
      total: 0,
      success: 0,
      failed: 0,
      denied: 0,
      suspicious: 0,
      highRisk: 0,
      criticalRisk: 0,
    };
  } catch (error) {
    logger.error('Failed to get audit statistics', { error: error.message });
    throw error;
  }
};

/**
 * Clean up old audit logs
 */
const cleanupOldAuditLogs = async (daysToKeep = 90) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    const result = await Audit.deleteMany({
      createdAt: { $lt: cutoffDate },
      riskLevel: { $ne: 'CRITICAL' }, // Keep critical logs longer
    });
    
    logger.info('Cleaned up old audit logs', {
      deletedCount: result.deletedCount,
      cutoffDate,
    });
    
    return result;
  } catch (error) {
    logger.error('Failed to cleanup old audit logs', { error: error.message });
    throw error;
  }
};

module.exports = {
  createAuditLog,
  getAuditLogs,
  getAuditStatistics,
  cleanupOldAuditLogs,
  sendSecurityAlert,
};


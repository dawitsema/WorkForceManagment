const auditService = require('../services/audit.service');
const { asyncHandler } = require('../middlewares/error.middleware');

/**
 * Get audit logs
 */
const getAuditLogs = asyncHandler(async (req, res) => {
  const filters = {
    userId: req.query.userId,
    username: req.query.username,
    action: req.query.action,
    status: req.query.status,
    isSuspicious: req.query.isSuspicious === 'true' ? true : req.query.isSuspicious === 'false' ? false : undefined,
    riskLevel: req.query.riskLevel,
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  };
  
  const options = {
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 50,
    sortBy: req.query.sortBy || 'createdAt',
    sortOrder: req.query.sortOrder || 'desc',
  };
  
  const result = await auditService.getAuditLogs(filters, options);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Get audit statistics
 */
const getAuditStatistics = asyncHandler(async (req, res) => {
  const filters = {
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  };
  
  const stats = await auditService.getAuditStatistics(filters);
  
  res.status(200).json({
    success: true,
    data: stats,
  });
});

module.exports = {
  getAuditLogs,
  getAuditStatistics,
};


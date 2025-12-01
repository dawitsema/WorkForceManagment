const { logError } = require('./logging.middleware');
const { createAuditLog } = require('../services/audit.service');

/**
 * Global error handling middleware
 */
const errorHandler = async (err, req, res, next) => {
  // Log error
  logError(err, {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userId: req.user?.id,
    username: req.user?.username,
  });
  
  // Create audit log for errors
  if (req.user) {
    try {
      await createAuditLog({
        userId: req.user._id,
        username: req.user.username,
        action: 'OTHER',
        resource: req.path,
        status: 'FAILED',
        statusCode: err.statusCode || 500,
        errorMessage: err.message,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        isSuspicious: err.statusCode === 403 || err.statusCode === 401,
        riskLevel: err.statusCode === 403 ? 'HIGH' : 'MEDIUM',
      });
    } catch (auditError) {
      // Don't fail if audit logging fails
      console.error('Failed to create audit log:', auditError);
    }
  }
  
  // Determine status code
  const statusCode = err.statusCode || err.status || 500;
  
  // Error response
  const errorResponse = {
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  };
  
  // Add validation errors if present
  if (err.errors) {
    errorResponse.errors = err.errors;
  }
  
  res.status(statusCode).json(errorResponse);
};

/**
 * 404 Not Found handler
 */
const notFoundHandler = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

/**
 * Async handler wrapper to catch errors in async routes
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
};


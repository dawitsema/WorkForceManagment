const backupService = require('../services/backup.service');
const { asyncHandler } = require('../middlewares/error.middleware');

/**
 * Create backup
 */
const createBackup = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  
  const result = await backupService.createBackup(userId);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Restore backup
 */
const restoreBackup = asyncHandler(async (req, res) => {
  const { backupFileName } = req.body;
  const userId = req.user._id;
  
  if (!backupFileName) {
    return res.status(400).json({
      success: false,
      message: 'Backup file name is required',
    });
  }
  
  const result = await backupService.restoreBackup(backupFileName, userId);
  
  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * List backups
 */
const listBackups = asyncHandler(async (req, res) => {
  const backups = await backupService.listBackups();
  
  res.status(200).json({
    success: true,
    data: backups,
  });
});

module.exports = {
  createBackup,
  restoreBackup,
  listBackups,
};


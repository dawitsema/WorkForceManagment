const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');
const { logger } = require('../middlewares/logging.middleware');
const { createAuditLog } = require('./audit.service');

const execAsync = promisify(exec);

/**
 * Create database backup
 */
const createBackup = async (userId = null) => {
  try {
    const backupDir = process.env.BACKUP_PATH || path.join(process.cwd(), 'backups');
    
    // Ensure backup directory exists
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `backup-${timestamp}.json`;
    const backupPath = path.join(backupDir, backupFileName);
    
    // Get all collections
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    
    const backupData = {
      timestamp: new Date().toISOString(),
      version: '1.0',
      collections: {},
    };
    
    // Backup each collection
    for (const collection of collections) {
      const collectionName = collection.name;
      const Collection = db.collection(collectionName);
      const documents = await Collection.find({}).toArray();
      backupData.collections[collectionName] = documents;
    }
    
    // Write backup to file
    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
    
    // Compress backup (optional - requires zlib)
    const compressedPath = `${backupPath}.gz`;
    // In production, use zlib to compress
    
    logger.info('Database backup created', {
      backupPath,
      collections: Object.keys(backupData.collections).length,
    });
    
    // Create audit log
    if (userId) {
      await createAuditLog({
        userId,
        username: userId ? (await require('../models/user.model').findById(userId))?.username : 'SYSTEM',
        action: 'BACKUP_CREATED',
        resource: 'DATABASE',
        status: 'SUCCESS',
        statusCode: 200,
        requestData: { backupPath, backupFileName },
      });
    }
    
    return {
      success: true,
      backupPath,
      backupFileName,
      timestamp: backupData.timestamp,
      collections: Object.keys(backupData.collections),
    };
  } catch (error) {
    logger.error('Failed to create backup', { error: error.message });
    throw error;
  }
};

/**
 * Restore database from backup
 */
const restoreBackup = async (backupFileName, userId = null) => {
  try {
    const backupDir = process.env.BACKUP_PATH || path.join(process.cwd(), 'backups');
    const backupPath = path.join(backupDir, backupFileName);
    
    if (!fs.existsSync(backupPath)) {
      throw new Error('Backup file not found');
    }
    
    // Read backup file
    const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    
    const db = mongoose.connection.db;
    
    // Restore each collection
    for (const [collectionName, documents] of Object.entries(backupData.collections)) {
      const Collection = db.collection(collectionName);
      
      // Clear existing data (optional - you might want to merge instead)
      // await Collection.deleteMany({});
      
      // Insert documents
      if (documents.length > 0) {
        await Collection.insertMany(documents, { ordered: false });
      }
    }
    
    logger.info('Database backup restored', {
      backupPath,
      collections: Object.keys(backupData.collections).length,
    });
    
    // Create audit log
    if (userId) {
      await createAuditLog({
        userId,
        username: userId ? (await require('../models/user.model').findById(userId))?.username : 'SYSTEM',
        action: 'BACKUP_RESTORED',
        resource: 'DATABASE',
        status: 'SUCCESS',
        statusCode: 200,
        requestData: { backupPath, backupFileName },
        isSuspicious: true,
        riskLevel: 'HIGH',
      });
    }
    
    return {
      success: true,
      message: 'Backup restored successfully',
      collections: Object.keys(backupData.collections),
    };
  } catch (error) {
    logger.error('Failed to restore backup', { error: error.message });
    throw error;
  }
};

/**
 * List available backups
 */
const listBackups = async () => {
  try {
    const backupDir = process.env.BACKUP_PATH || path.join(process.cwd(), 'backups');
    
    if (!fs.existsSync(backupDir)) {
      return [];
    }
    
    const files = fs.readdirSync(backupDir)
      .filter(file => file.startsWith('backup-') && file.endsWith('.json'))
      .map(file => {
        const filePath = path.join(backupDir, file);
        const stats = fs.statSync(filePath);
        return {
          fileName: file,
          size: stats.size,
          createdAt: stats.birthtime,
          modifiedAt: stats.mtime,
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);
    
    return files;
  } catch (error) {
    logger.error('Failed to list backups', { error: error.message });
    throw error;
  }
};

/**
 * Delete old backups
 */
const cleanupOldBackups = async (retentionDays = 30) => {
  try {
    const backupDir = process.env.BACKUP_PATH || path.join(process.cwd(), 'backups');
    
    if (!fs.existsSync(backupDir)) {
      return { deleted: 0 };
    }
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    
    const files = fs.readdirSync(backupDir)
      .filter(file => file.startsWith('backup-') && file.endsWith('.json'));
    
    let deletedCount = 0;
    
    for (const file of files) {
      const filePath = path.join(backupDir, file);
      const stats = fs.statSync(filePath);
      
      if (stats.birthtime < cutoffDate) {
        fs.unlinkSync(filePath);
        deletedCount++;
      }
    }
    
    logger.info('Cleaned up old backups', {
      deletedCount,
      retentionDays,
    });
    
    return { deleted: deletedCount };
  } catch (error) {
    logger.error('Failed to cleanup old backups', { error: error.message });
    throw error;
  }
};

module.exports = {
  createBackup,
  restoreBackup,
  listBackups,
  cleanupOldBackups,
};


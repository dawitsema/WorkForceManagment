require('dotenv').config();
const app = require('./config/app');
const connectDatabase = require('./config/database');
const { requestLogger } = require('./middlewares/logging.middleware');
const { errorHandler, notFoundHandler } = require('./middlewares/error.middleware');
const cron = require('node-cron');
const { createBackup, cleanupOldBackups } = require('./services/backup.service');
const { cleanupOldAuditLogs } = require('./services/audit.service');

// Import routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const adminRoutes = require('./routes/admin.routes');

// Request logging
app.use(requestLogger);

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

// Setup scheduled tasks
const setupCronJobs = () => {
  // Backup schedule (default: daily at 2 AM)
  const backupSchedule = process.env.BACKUP_SCHEDULE || '0 2 * * *';
  cron.schedule(backupSchedule, async () => {
    try {
      console.log('Running scheduled backup...');
      await createBackup();
      console.log('Scheduled backup completed');
    } catch (error) {
      console.error('Scheduled backup failed:', error.message);
    }
  });
  
  // Cleanup old backups (weekly on Sunday at 3 AM)
  cron.schedule('0 3 * * 0', async () => {
    try {
      const retentionDays = parseInt(process.env.BACKUP_RETENTION_DAYS) || 30;
      console.log('Cleaning up old backups...');
      await cleanupOldBackups(retentionDays);
      console.log('Backup cleanup completed');
    } catch (error) {
      console.error('Backup cleanup failed:', error.message);
    }
  });
  
  // Cleanup old audit logs (weekly on Sunday at 4 AM)
  cron.schedule('0 4 * * 0', async () => {
    try {
      console.log('Cleaning up old audit logs...');
      await cleanupOldAuditLogs(90);
      console.log('Audit log cleanup completed');
    } catch (error) {
      console.error('Audit log cleanup failed:', error.message);
    }
  });
  
  console.log('Cron jobs scheduled');
};

// Initialize application
const initializeApp = async () => {
  try {
    // Connect to database
    await connectDatabase();
    
    // Setup cron jobs
    setupCronJobs();
    
    console.log('Application initialized successfully');
  } catch (error) {
    console.error('Failed to initialize application:', error);
    process.exit(1);
  }
};

// Initialize on module load
initializeApp();

module.exports = app;


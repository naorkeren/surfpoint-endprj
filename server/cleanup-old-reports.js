const { connect } = require('./db');
const UserReport = require('./models/UserReport');

async function cleanupOldReports() {
  try {
    await connect();
    console.log('Connected to MongoDB');

    // מחיקת דיווחים ישנים מ-6 שעות
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);

    const result = await UserReport.deleteMany({
      createdAt: { $lt: sixHoursAgo }
    });

    console.log(`Deleted ${result.deletedCount} old reports`);
    process.exit(0);
  } catch (error) {
    console.error('Cleanup failed:', error);
    process.exit(1);
  }
}
cleanupOldReports();

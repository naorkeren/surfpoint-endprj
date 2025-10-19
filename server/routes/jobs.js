const express = require('express');
const router = express.Router();
const { authenticateToken, requireAdmin } = require('../authMiddleware');
const { successResponse, errorResponse } = require('../utils/validation');

// MongoDB Agenda imports
const Agenda = require('agenda');

/**
 * יצירת connection לAgenda לשאילתות (readonly)
 */
function createAgendaConnection() {
  const mongoUri = process.env.AGENDA_DB_URI || process.env.MONGO_URI;
  const collection = process.env.AGENDA_COLLECTION || 'jobs';
  
  return new Agenda({
    db: { 
      address: mongoUri,
      collection: collection,
      options: {
        useUnifiedTopology: true,
        useNewUrlParser: true
      }
    }
  });
}

/**
 * שליפת סטטיסטיקות job לפי שם
 */
async function getJobStats(agenda, jobName, hours = 24) {
  try {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    // שליפת כל הרצות של ה-job ב-24 שעות אחרונות
    const jobs = await agenda.jobs(
      { 
        name: jobName,
        $or: [
          { lastRunAt: { $gte: since } },
          { lastFinishedAt: { $gte: since } },
          { failedAt: { $gte: since } }
        ]
      },
      { lastRunAt: -1, lastFinishedAt: -1 }
    );

    let lastRunAt = null;
    let lastFinishedAt = null;
    let successCount = 0;
    let errorCount = 0;
    let errors = [];
    let isRunning = false;

    jobs.forEach(job => {
      const attrs = job.attrs;
      
      // מציאת lastRunAt הכי עדכני
      if (attrs.lastRunAt && (!lastRunAt || attrs.lastRunAt > lastRunAt)) {
        lastRunAt = attrs.lastRunAt;
      }
      
      // מציאת lastFinishedAt הכי עדכני
      if (attrs.lastFinishedAt && (!lastFinishedAt || attrs.lastFinishedAt > lastFinishedAt)) {
        lastFinishedAt = attrs.lastFinishedAt;
      }
      
      // בדיקה אם ה-job רץ כעת
      if (attrs.lastRunAt && !attrs.lastFinishedAt) {
        isRunning = true;
      }
      
      // ספירת הצלחות ושגיאות
      if (attrs.lastFinishedAt && attrs.lastFinishedAt >= since) {
        if (attrs.failedAt && attrs.failedAt >= attrs.lastFinishedAt) {
          errorCount++;
          errors.push({
            time: attrs.failedAt,
            reason: attrs.failReason || 'Unknown error',
            data: attrs.data || {}
          });
        } else {
          successCount++;
        }
      }
    });

    // בדיקת בריאות כללית
    const totalRuns = successCount + errorCount;
    const successRate = totalRuns > 0 ? (successCount / totalRuns) * 100 : 0;
    const ok = successRate >= 80 && errorCount < 5; // 80% הצלחה ופחות מ-5 שגיאות

    return {
      lastRunAt,
      lastFinishedAt,
      isRunning,
      ok,
      successCount,
      errorCount,
      errors24h: errorCount,
      successRate: Math.round(successRate),
      totalRuns,
      errors: errors.slice(0, 5) // רק 5 השגיאות האחרונות
    };

  } catch (error) {
    console.error(`Error getting stats for job ${jobName}:`, error);
    return {
      lastRunAt: null,
      lastFinishedAt: null,
      isRunning: false,
      ok: false,
      successCount: 0,
      errorCount: 0,
      errors24h: 0,
      successRate: 0,
      totalRuns: 0,
      errors: [],
      error: error.message
    };
  }
}

/**
 * GET /api/jobs/health
 * החזרת סטטוס בריאות של כל ה-background jobs
 */
router.get('/health', authenticateToken, requireAdmin, async (req, res) => {
  let agenda = null;
  
  try {
    console.log('🏥 Fetching jobs health status...');
    
    // יצירת חיבור לAgenda
    agenda = createAgendaConnection();
    
    // שליפת סטטיסטיקות לכל job
    const [ingestStats, evalStats, cleanupStats, proximityStats] = await Promise.all([
      getJobStats(agenda, 'ingest-forecasts'),
      getJobStats(agenda, 'evaluate-conditions'),
      getJobStats(agenda, 'cleanup-notifications'),
      getJobStats(agenda, 'check-proximity')
    ]);

    // בדיקת בריאות כללית של המערכת
    const allJobs = [ingestStats, evalStats, cleanupStats, proximityStats];
    const healthyJobs = allJobs.filter(job => job.ok).length;
    const systemOk = healthyJobs >= 2; // לפחות 2 jobs עובדים

    const healthData = {
      systemStatus: {
        ok: systemOk,
        healthyJobs,
        totalJobs: allJobs.length,
        timestamp: new Date().toISOString()
      },
      jobs: {
        ingest: {
          name: 'ingest-forecasts',
          description: 'Open-Meteo forecast ingestion',
          ...ingestStats
        },
        eval: {
          name: 'evaluate-conditions',
          description: 'Ideal conditions evaluation',
          ...evalStats
        },
        cleanup: {
          name: 'cleanup-notifications',
          description: 'Old notifications cleanup',
          ...cleanupStats
        },
        proximity: {
          name: 'check-proximity',
          description: 'User proximity checks',
          ...proximityStats
        }
      },
      environment: {
        jobsEnabled: process.env.JOBS_ENABLED === 'true',
        cronIngest: process.env.CRON_INGEST_FORECASTS || '*/30 * * * *',
        cronEval: process.env.CRON_EVAL_CONDITIONS || '*/10 * * * *',
        agendaCollection: process.env.AGENDA_COLLECTION || 'jobs',
        agendaConcurrency: parseInt(process.env.AGENDA_CONCURRENCY) || 5
      }
    };

    console.log(`✅ Jobs health check completed - System ${systemOk ? 'OK' : 'DEGRADED'}`);

    const response = successResponse(healthData);
    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('❌ Jobs health check failed:', error);
    const response = errorResponse(error.message, 'HEALTH_CHECK_FAILED', 500);
    res.status(response.status).json(response.body);
  } finally {
    // ניקוי החיבור
    if (agenda) {
      try {
        await agenda.stop();
      } catch (cleanupError) {
        console.warn('Warning: Failed to cleanup agenda connection:', cleanupError.message);
      }
    }
  }
});

/**
 * GET /api/jobs/status
 * סטטוס מהיר של המערכת ללא פרטים מעמיקים
 */
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const status = {
      jobsWorkerExpected: true,
      lastCheck: new Date().toISOString(),
      environment: {
        jobsEnabled: process.env.JOBS_ENABLED === 'true',
        agendaCollection: process.env.AGENDA_COLLECTION || 'jobs'
      },
      message: 'Use /api/jobs/health for detailed status (requires admin)'
    };

    const response = successResponse(status);
    res.status(response.status).json(response.body);

  } catch (error) {
    const response = errorResponse(error.message, 'STATUS_CHECK_FAILED', 500);
    res.status(response.status).json(response.body);
  }
});

module.exports = router;

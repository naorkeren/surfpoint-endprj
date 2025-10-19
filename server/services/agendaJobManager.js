const Agenda = require('agenda');

/**
 * Agenda Job Manager
 * מנהל background jobs באמצעות Agenda.js
 */
class AgendaJobManager {
  constructor() {
    const mongoUri = process.env.AGENDA_DB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/SurfingPointDB';
    const collection = process.env.AGENDA_COLLECTION || 'jobs';
    
    this.agenda = new Agenda({
      db: { 
        address: mongoUri,
        collection: collection,
        options: {
          useUnifiedTopology: true,
          useNewUrlParser: true
        }
      },
      processEvery: '10 seconds',
      maxConcurrency: parseInt(process.env.AGENDA_CONCURRENCY) || 5
    });

    this.isStarted = false;
    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.agenda.on('ready', () => {
      console.log('📋 Agenda connected to MongoDB');
    });

    this.agenda.on('start', (job) => {
      console.log(`🚀 Job started: ${job.attrs.name} [${job.attrs._id}]`);
    });

    this.agenda.on('complete', (job) => {
      const duration = Date.now() - job.attrs.lastRunAt;
      console.log(`✅ Job completed: ${job.attrs.name} [${job.attrs._id}] (${duration}ms)`);
    });

    this.agenda.on('fail', (err, job) => {
      console.error(`❌ Job failed: ${job.attrs.name} [${job.attrs._id}]`, err.message);
    });

    this.agenda.on('error', (err) => {
      console.error('💥 Agenda error:', err);
    });
  }

  async start() {
    if (this.isStarted) {
      console.log('⚠️ Agenda already started');
      return;
    }

    try {
      await this.agenda.start();
      this.isStarted = true;
      console.log('✅ Agenda job manager started');
    } catch (error) {
      console.error('❌ Failed to start Agenda:', error);
      throw error;
    }
  }

  async stop() {
    if (!this.isStarted) {
      console.log('⚠️ Agenda not started');
      return;
    }

    try {
      await this.agenda.stop();
      this.isStarted = false;
      console.log('✅ Agenda job manager stopped');
    } catch (error) {
      console.error('❌ Failed to stop Agenda:', error);
      throw error;
    }
  }

  /**
   * הגדרת job חדש
   * תומך בשתי צורות:
   * 1) define(name, processor)
   * 2) define(name, options, processor)  // כמו Agenda המקורי
   * @param {string} name שם ה-job
   * @param {Object|Function} optionsOrProcessor options או פונקציה
   * @param {Function} maybeProcessor פונקציה (אם הפרמטר השני הוא options)
   */
  define(name, optionsOrProcessor, maybeProcessor) {
    let options = null;
    let processor = null;

    if (typeof optionsOrProcessor === 'function') {
      // צורה 1: (name, processor)
      processor = optionsOrProcessor;
    } else {
      // צורה 2: (name, options, processor)
      options = optionsOrProcessor || {};
      processor = maybeProcessor;
    }

    if (typeof processor !== 'function') {
      throw new Error(`define("${name}"): processor must be a function`);
    }

    if (options) {
      // עם options (lockLifetime, concurrency וכו')
      this.agenda.define(name, options, async (job) => {
        try {
          return await processor(job);
        } catch (error) {
          console.error(`Job ${name} failed:`, error);
          throw error;
        }
      });
    } else {
      // ללא options
      this.agenda.define(name, async (job) => {
        try {
          return await processor(job);
        } catch (error) {
          console.error(`Job ${name} failed:`, error);
          throw error;
        }
      });
    }
  }

  /**
   * תזמון job חוזר
   * @param {string} interval CRON expression או תדירות
   * @param {string} name שם ה-job
   * @param {Object} data נתונים לhob
   */
  async every(interval, name, data = {}) {
    try {
      await this.agenda.every(interval, name, data);
      console.log(`⏰ Scheduled recurring job: ${name} (${interval})`);
    } catch (error) {
      console.error(`Failed to schedule job ${name}:`, error);
      throw error;
    }
  }

  /**
   * הפעלה מיידית של job
   * @param {string} name שם ה-job
   * @param {Object} data נתונים ל-job
   */
  async now(name, data = {}) {
    try {
      const job = await this.agenda.now(name, data);
      console.log(`🔄 Triggered immediate job: ${name}`);
      return job;
    } catch (error) {
      console.error(`Failed to trigger job ${name}:`, error);
      throw error;
    }
  }

  /**
   * תזמון job לזמן ספציפי
   * @param {Date|string} when מתי להפעיל
   * @param {string} name שם ה-job
   * @param {Object} data נתונים ל-job
   */
  async schedule(when, name, data = {}) {
    try {
      const job = await this.agenda.schedule(when, name, data);
      console.log(`📅 Scheduled job: ${name} for ${when}`);
      return job;
    } catch (error) {
      console.error(`Failed to schedule job ${name}:`, error);
      throw error;
    }
  }

  /**
   * ביטול job
   * @param {string} name שם ה-job
   * @param {Object} query שאילתת מסנן
   */
  async cancel(name, query = {}) {
    try {
      const result = await this.agenda.cancel({ name, ...query });
      console.log(`🗑️ Cancelled ${result} jobs: ${name}`);
      return result;
    } catch (error) {
      console.error(`Failed to cancel job ${name}:`, error);
      throw error;
    }
  }

  /**
   * קבלת סטטיסטיקות jobs
   */
  async getStats() {
    try {
      const jobs = await this.agenda.jobs({});
      const stats = {
        total: jobs.length,
        running: jobs.filter(job => job.attrs.lockedAt && !job.attrs.lastFinishedAt).length,
        scheduled: jobs.filter(job => job.attrs.nextRunAt > new Date()).length,
        failed: jobs.filter(job => job.attrs.failedAt).length,
        completed: jobs.filter(job => job.attrs.lastFinishedAt && !job.attrs.failedAt).length
      };

      return stats;
    } catch (error) {
      console.error('Failed to get job stats:', error);
      return { error: error.message };
    }
  }

  /**
   * קבלת רשימת jobs
   * @param {Object} query שאילתת מסנן
   * @param {number} limit מגבלת תוצאות
   */
  async listJobs(query = {}, limit = 50) {
    try {
      const jobs = await this.agenda.jobs(query, { limit });
      return jobs.map(job => ({
        name: job.attrs.name,
        nextRunAt: job.attrs.nextRunAt,
        lastRunAt: job.attrs.lastRunAt,
        lastFinishedAt: job.attrs.lastFinishedAt,
        failedAt: job.attrs.failedAt,
        failReason: job.attrs.failReason,
        data: job.attrs.data
      }));
    } catch (error) {
      console.error('Failed to list jobs:', error);
      return [];
    }
  }

  /**
   * בדיקת בריאות המערכת
   */
  async healthCheck() {
    try {
      const stats = await this.getStats();
      
      return {
        status: this.isStarted ? 'running' : 'stopped',
        connected: this.agenda._db !== null,
        stats
      };
    } catch (error) {
      return {
        status: 'error',
        error: error.message
      };
    }
  }
}

module.exports = AgendaJobManager;

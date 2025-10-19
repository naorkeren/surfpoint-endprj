const cron = require('node-cron');
const forecastProcessor = require('./forecastProcessor');

/**
 * שירות טיימר לעדכונים אוטומטיים מ-Open-Meteo
 * מפעיל עדכון תחזיות כל שעה ברגע 0 (כפי שהומלץ על ידי Open-Meteo)
 */
class TimerService {
  constructor() {
    this.jobs = new Map();
    this.isRunning = false;
  }

  /**
   * התחלת שירות הטיימר
   */
  start() {
    if (this.isRunning) {
      console.log('⏰ Timer service already running');
      return;
    }

    console.log('🚀 Starting Timer Service...');

    // עדכון תחזיות כל שעה ברגע 0
    // CRON format: 0 * * * * = כל שעה ברגע 0
    const forecastJob = cron.schedule('0 * * * *', async () => {
      try {
        console.log(`⏰ [${new Date().toISOString()}] Starting scheduled forecast update`);
        const result = await forecastProcessor.processAllBeaches();
        
        if (result.skipped) {
          console.log('⏳ Forecast update skipped - already in progress');
        } else {
          console.log(`✅ Scheduled forecast update completed: ${result.processed} beaches processed`);
        }
      } catch (error) {
        console.error('💥 Scheduled forecast update failed:', error.message);
      }
    }, {
      scheduled: false // לא מתחיל אוטומטית
    });

    // שמירת הג'וב
    this.jobs.set('forecast-update', forecastJob);

    // התחלת הג'וב
    forecastJob.start();
    
    this.isRunning = true;
    console.log('✅ Timer Service started successfully');
    console.log('   • Forecast updates: Every hour at minute 0');
    console.log('   • Next update:', this.getNextUpdateTime());
  }

  /**
   * עצירת שירות הטיימר
   */
  stop() {
    if (!this.isRunning) {
      console.log('⏰ Timer service not running');
      return;
    }

    console.log('🛑 Stopping Timer Service...');

    // עצירת כל הג'ובים
    for (const [name, job] of this.jobs) {
      job.stop();
      console.log(`   • Stopped job: ${name}`);
    }

    this.jobs.clear();
    this.isRunning = false;
    console.log('✅ Timer Service stopped');
  }

  /**
   * הפעלה מיידית של עדכון תחזיות (לצורכי בדיקה)
   * @returns {Promise<Object>} תוצאות העיבוד
   */
  async runForecastUpdateNow() {
    console.log('🔄 Running immediate forecast update...');
    try {
      const result = await forecastProcessor.processAllBeaches();
      console.log('✅ Immediate forecast update completed');
      return result;
    } catch (error) {
      console.error('❌ Immediate forecast update failed:', error.message);
      throw error;
    }
  }

  /**
   * הוספת ג'וב מותאם אישית
   * @param {string} name שם הג'וב
   * @param {string} cronExpression ביטוי CRON
   * @param {Function} taskFunction פונקציה לביצוע
   */
  addCustomJob(name, cronExpression, taskFunction) {
    if (this.jobs.has(name)) {
      console.log(`⚠️ Job ${name} already exists, stopping old one`);
      this.jobs.get(name).stop();
    }

    const job = cron.schedule(cronExpression, taskFunction, {
      scheduled: false
    });

    this.jobs.set(name, job);
    
    if (this.isRunning) {
      job.start();
      console.log(`✅ Added and started custom job: ${name}`);
    } else {
      console.log(`📝 Added custom job: ${name} (will start when service starts)`);
    }
  }

  /**
   * הסרת ג'וב מותאם אישית
   * @param {string} name שם הג'וב
   */
  removeCustomJob(name) {
    if (!this.jobs.has(name)) {
      console.log(`⚠️ Job ${name} not found`);
      return false;
    }

    const job = this.jobs.get(name);
    job.stop();
    this.jobs.delete(name);
    console.log(`🗑️ Removed job: ${name}`);
    return true;
  }

  /**
   * קבלת זמן העדכון הבא
   * @returns {string}
   */
  getNextUpdateTime() {
    const now = new Date();
    const nextHour = new Date(now);
    nextHour.setHours(now.getHours() + 1, 0, 0, 0);
    return nextHour.toISOString();
  }

  /**
   * קבלת סטטוס השירות
   * @returns {Object}
   */
  getStatus() {
    const jobsStatus = [];
    
    for (const [name] of this.jobs) {
      jobsStatus.push({
        name,
        running: this.isRunning
      });
    }

    return {
      isRunning: this.isRunning,
      totalJobs: this.jobs.size,
      jobs: jobsStatus,
      nextForecastUpdate: this.isRunning ? this.getNextUpdateTime() : null,
      uptime: this.isRunning ? 'Running' : 'Stopped'
    };
  }

  /**
   * בדיקת בריאות השירות
   * @returns {Promise<Object>}
   */
  async healthCheck() {
    try {
      const processorHealth = await forecastProcessor.healthCheck();
      
      return {
        timer: {
          status: this.isRunning ? 'running' : 'stopped',
          jobs: this.jobs.size,
          nextUpdate: this.getNextUpdateTime()
        },
        processor: processorHealth
      };
    } catch (error) {
      return {
        timer: {
          status: 'error',
          error: error.message
        }
      };
    }
  }

  /**
   * רענון מיידי של התחזיות (API endpoint helper)
   * @returns {Promise<Object>}
   */
  async refreshForecasts() {
    return await this.runForecastUpdateNow();
  }
}

// יצירת instance יחיד
const timerService = new TimerService();

// אירועי shutdown graceful
process.on('SIGTERM', () => {
  console.log('📧 Received SIGTERM, stopping timer service...');
  timerService.stop();
});

process.on('SIGINT', () => {
  console.log('📧 Received SIGINT, stopping timer service...');
  timerService.stop();
});

module.exports = timerService;

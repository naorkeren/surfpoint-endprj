// jobs.js - Worker Process for Background Jobs
'use strict';

require('dotenv').config();
const { connect } = require('./db');

// Job Services
const AgendaJobManager = require('./services/agendaJobManager');
const { runIngest } = require('./services/forecastProcessor');
const idealConditionsEvaluator = require('./services/idealConditionsEvaluator');
const proximityNotificationService = require('./services/proximityNotificationService');
const { produceForecastNotifications } = require('./utils/notificationProducer');

// Open-Meteo Adapter
const OpenMeteoAdapter = require('./adapters/forecast/open-meteo');

// Models
const Beach = require('./models/Beach');
const SurfForecast = require('./models/SurfForecast');
const Notification = require('./models/Notification');

/**
 * מחלקה ללוגים מובנים של Jobs
 */
class JobLogger {
  static log(jobName, level, message, metadata = {}) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level,
      job: jobName,
      message,
      ...metadata
    };
    
    const logString = JSON.stringify(logEntry);
    
    switch (level) {
      case 'error':
        console.error(logString);
        break;
      case 'warn':
        console.warn(logString);
        break;
      case 'info':
      default:
        console.log(logString);
        break;
    }
  }

  static info(jobName, message, metadata = {}) {
    this.log(jobName, 'info', message, metadata);
  }

  static warn(jobName, message, metadata = {}) {
    this.log(jobName, 'warn', message, metadata);
  }

  static error(jobName, message, metadata = {}) {
    this.log(jobName, 'error', message, metadata);
  }

  static jobStart(jobName, metadata = {}) {
    this.info(jobName, 'Job started', { 
      phase: 'start',
      startTime: new Date().toISOString(),
      ...metadata 
    });
  }

  static jobComplete(jobName, durationMs, metadata = {}) {
    this.info(jobName, 'Job completed successfully', { 
      phase: 'complete',
      durationMs,
      durationMinutes: Math.round(durationMs / 60000 * 100) / 100,
      ...metadata 
    });
  }

  static jobError(jobName, error, durationMs = null, metadata = {}) {
    this.error(jobName, 'Job failed', { 
      phase: 'error',
      error: error.message,
      stack: error.stack,
      durationMs,
      ...metadata 
    });
  }
}

/**
 * Jobs Worker Process
 * מפעיל רק את ה-background jobs, לא את השרת
 */
class JobsWorker {
  constructor() {
    this.agenda = null;
    this.isRunning = false;
  }

  async start() {
    try {
      console.log('🚀 Starting Jobs Worker...');

      // בדיקת הגדרות
      if (process.env.JOBS_ENABLED !== 'true') {
        console.log('⏸️ Jobs are disabled (JOBS_ENABLED=false)');
        return;
      }

      // התחברות למסד נתונים
      await connect();
      console.log('📦 Connected to MongoDB for jobs');

      // הפעלת Agenda Job Manager
      this.agenda = new AgendaJobManager();
      await this.agenda.start();

      // הגדרת Jobs
      await this.defineJobs();

      // תזמון Jobs
      await this.scheduleJobs();

      this.isRunning = true;
      console.log('✅ Jobs Worker started successfully');
      console.log(`   • Forecast Ingest: ${process.env.CRON_INGEST_FORECASTS || '*/30 * * * *'}`);
      console.log(`   • Conditions Eval: ${process.env.CRON_EVAL_CONDITIONS || '*/10 * * * *'}`);

    } catch (error) {
      console.error('💥 Failed to start Jobs Worker:', error);
      process.exit(1);
    }
  }

  async defineJobs() {
    console.log('📋 Defining background jobs...');

    // Job: Ingest תחזיות מ-Open-Meteo
    this.agenda.agenda.define('ingest-forecasts', { 
      lockLifetime: 10 * 60 * 1000, // 10 דקות
      concurrency: 2 
    }, async (job) => {
      const jobId = job.attrs._id || 'unknown';
      const startTime = Date.now();
      
      JobLogger.jobStart('ingest-forecasts', { jobId });

      try {
        const result = await runIngest({ windowHours: 72 });
        const duration = Date.now() - startTime;
        
        JobLogger.jobComplete('ingest-forecasts', duration, {
          jobId,
          upserts: result.upserts
        });

        return { 
          status: 'completed', 
          upserts: result.upserts,
          duration 
        };

      } catch (error) {
        const duration = Date.now() - startTime;
        JobLogger.jobError('ingest-forecasts', error, duration, { jobId });
        
        // אל תפיל את ה-worker - רק דלג למחזור הבא
        return { 
          status: 'failed', 
          error: error.message,
          duration 
        };
      }
    });

    // Job: הערכת תנאים אידיאליים והתראות
    this.agenda.agenda.define('evaluate-conditions', { 
      lockLifetime: 5 * 60 * 1000, // 5 דקות
      concurrency: 3 
    }, async (job) => {
      const jobId = job.attrs._id || 'unknown';
      const startTime = Date.now();
      
      JobLogger.jobStart('evaluate-conditions', { jobId });

      try {
        const result = await this.runEvaluate();
        const duration = Date.now() - startTime;
        
        JobLogger.jobComplete('evaluate-conditions', duration, {
          jobId,
          evaluated: result.evaluated,
          ideal: result.ideal,
          dangerous: result.dangerous,
          errors: result.errors,
          notificationsPerForecast: result.evaluated > 0 ? Math.round((result.ideal + result.dangerous) / result.evaluated * 100) / 100 : 0
        });

        return { 
          status: 'completed', 
          evaluated: result.evaluated,
          ideal: result.ideal,
          dangerous: result.dangerous,
          duration 
        };

      } catch (error) {
        const duration = Date.now() - startTime;
        JobLogger.jobError('evaluate-conditions', error, duration, { jobId });
        
        // אל תפיל את ה-worker - רק דלג למחזור הבא
        return { 
          status: 'failed', 
          error: error.message,
          duration 
        };
      }
    });

    // Job: ניקוי התראות ישנות
    this.agenda.agenda.define('cleanup-notifications', async (job) => {
      console.log('🧹 Starting notifications cleanup job...');

      try {
        const deleted = await proximityNotificationService.cleanupOldProximityNotifications();
        
        console.log(`✅ Notifications cleanup completed: ${deleted} notifications deleted`);
        return { status: 'completed', deleted };

      } catch (error) {
        console.error('❌ Notifications cleanup job failed:', error.message);
        throw error;
      }
    });

    // Job: בדיקת קרבה למשתמשים
    this.agenda.agenda.define('check-proximity', async (job) => {
      console.log('📍 Starting proximity check job...');

      try {
        const result = await proximityNotificationService.processAllUsersProximity();
        
        console.log(`✅ Proximity check completed: ${result.processed} users, ${result.notifications} notifications`);
        return result;

      } catch (error) {
        console.error('❌ Proximity check job failed:', error.message);
        throw error;
      }
    });

    console.log('📋 Jobs defined successfully');
  }

  async scheduleJobs() {
    console.log('⏰ Scheduling background jobs...');

    // תזמון עדכון תחזיות
    const forecastCron = process.env.CRON_INGEST_FORECASTS || '*/30 * * * *';
    await this.agenda.every(forecastCron, 'ingest-forecasts', {}, { unique: true });
    console.log(`   • Forecast ingest scheduled: ${forecastCron}`);

    // תזמון הערכת תנאים
    const conditionsCron = process.env.CRON_EVAL_CONDITIONS || '*/10 * * * *';
    await this.agenda.every(conditionsCron, 'evaluate-conditions', {}, { unique: true });
    console.log(`   • Conditions evaluation scheduled: ${conditionsCron}`);

    // תזמון ניקוי התראות (כל יום ב-02:00)
    await this.agenda.every('0 2 * * *', 'cleanup-notifications');
    console.log('   • Notifications cleanup scheduled: 0 2 * * *');

    // תזמון בדיקת קרבה (כל שעה)
    await this.agenda.every('0 * * * *', 'check-proximity');
    console.log('   • Proximity check scheduled: 0 * * * *');

    console.log('⏰ Jobs scheduled successfully');
  }

  /**
   * Job 2 - רצת Evaluate תנאים אידיאליים ומסוכנים
   * שולפת תחזיות חדשות, קוראת ל-Producer להתראות אידיאליות, ויוצרת התראות מסוכנות
   */
  async runEvaluate() {
    const stats = {
      evaluated: 0,
      ideal: 0,
      dangerous: 0,
      errors: 0
    };

    try {
      console.log('🔍 Starting evaluate-conditions job...');

      // חלון זמן: השעתיים הקרובות
      const now = new Date();
      const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);

      console.log(`⏰ Looking for forecasts between ${now.toISOString()} and ${twoHoursFromNow.toISOString()}`);

      // שליפת כל התחזיות בטווח 0-2 שעות
      const newForecasts = await SurfForecast.find({
        forecastDate: { 
          $gte: now,           // מעכשיו
          $lte: twoHoursFromNow // עד שעתיים קדימה
        }
      })
      .populate('beachId', 'name')
      .lean();

      console.log(`📊 Found ${newForecasts.length} forecasts in next 2 hours`);

      // הגדרות מסוכנות מהסביבה
      const dangerousWaveHeight = parseFloat(process.env.DANGEROUS_WAVE_M) || 2.5;
      const dangerousWindSpeed = parseFloat(process.env.DANGEROUS_WIND_KMH) || 45;

      console.log(`⚠️ Dangerous thresholds: waves ≥ ${dangerousWaveHeight}m, wind ≥ ${dangerousWindSpeed}km/h`);

      // עיבוד כל תחזית חדשה
      for (const forecast of newForecasts) {
        try {
          stats.evaluated++;

          // קריאה ל-Producer להתראות אידיאליות (אם קיימות העדפות משתמש)
          try {
            const idealResult = await produceForecastNotifications(
              forecast.beachId._id,
              forecast.beachId.name,
              {
                waveHeight: forecast.waveHeight,
                windSpeed: forecast.windSpeed,
                temperature: forecast.temperature,
                windDirection: forecast.windDirection,
                forecastDate: forecast.forecastDate
              }
            );

            if (idealResult && idealResult.created > 0) {
              stats.ideal += idealResult.created;
              console.log(`💫 Created ${idealResult.created} ideal notifications for ${forecast.beachId.name}`);
            }
          } catch (idealError) {
            console.error(`❌ Error creating ideal notifications for ${forecast.beachId.name}:`, idealError.message);
            stats.errors++;
          }

          // בדיקת תנאים מסוכנים
          const isDangerous = forecast.waveHeight >= dangerousWaveHeight || 
                             forecast.windSpeed >= dangerousWindSpeed;

          if (isDangerous) {
            try {
              await this.createDangerNotification(forecast, dangerousWaveHeight, dangerousWindSpeed);
              stats.dangerous++;
              console.log(`⚠️ Created danger notification for ${forecast.beachId.name}: wave=${forecast.waveHeight}m, wind=${forecast.windSpeed}km/h`);
            } catch (dangerError) {
              console.error(`❌ Error creating danger notification for ${forecast.beachId.name}:`, dangerError.message);
              stats.errors++;
            }
          }

        } catch (forecastError) {
          console.error(`❌ Error processing forecast ${forecast._id}:`, forecastError.message);
          stats.errors++;
        }
      }

      console.log(`📈 Evaluate Summary: ${stats.evaluated} forecasts evaluated, ${stats.ideal} ideal notifications, ${stats.dangerous} danger notifications, ${stats.errors} errors`);
      return stats;

    } catch (error) {
      console.error('💥 Critical error in runEvaluate:', error);
      stats.errors++;
      throw error;
    }
  }

  /**
   * יצירת התראת מסוכנות עם דה-דופ חלוני
   * @param {Object} forecast - תחזית מסוכנת
   * @param {number} dangerousWaveHeight - גובה גל מסוכן
   * @param {number} dangerousWindSpeed - מהירות רוח מסוכנת
   */
  async createDangerNotification(forecast, dangerousWaveHeight, dangerousWindSpeed) {
    const { createBucket } = require('./utils/notificationProducer');
    
    // יצירת bucket לדה-דופ (בדומה להתראות אידיאליות)
    const bucket = createBucket(forecast.forecastDate);
    
    // בדיקה אם כבר קיימת התראת מסוכנות לחוף זה בחלון הזמן
    const existingDanger = await Notification.findOne({
      beachId: forecast.beachId._id,
      type: 'danger',
      'meta.bucket': bucket
    });

    if (existingDanger) {
      console.log(`🔄 Danger notification already exists for beach ${forecast.beachId.name}, bucket ${bucket}`);
      return null;
    }

    // יצירת הודעת אזהרה
    let dangerReasons = [];
    if (forecast.waveHeight >= dangerousWaveHeight) {
      dangerReasons.push(`גלים גבוהים (${forecast.waveHeight}m)`);
    }
    if (forecast.windSpeed >= dangerousWindSpeed) {
      dangerReasons.push(`רוח חזקה (${forecast.windSpeed} קמ"ש)`);
    }

    const message = `⚠️ תנאים מסוכנים ב${forecast.beachId.name}: ${dangerReasons.join(', ')}. היזהרו!`;

    // יצירת התראה חדשה (כללית, לא למשתמש ספציפי)
    const notification = new Notification({
      beachId: forecast.beachId._id,
      message,
      type: 'danger',
      meta: {
        bucket,
        forecastData: {
          waveHeight: forecast.waveHeight,
          windSpeed: forecast.windSpeed,
          temperature: forecast.temperature
        },
        dangerousConditions: {
          waveThreshold: dangerousWaveHeight,
          windThreshold: dangerousWindSpeed,
          reasons: dangerReasons
        }
      }
    });

    await notification.save();
    console.log(`🆘 Created danger notification: ${message}`);
    return notification;
  }

  /**
   * Job 1 - רצת Ingest עיקרית לפי דרישות המדריך
   * שולפת חופים פעילים, קוראת מ-Open-Meteo, ועושה Upsert ל-DB
   */
  async runIngest() {
    const openMeteo = new OpenMeteoAdapter();
    const stats = {
      processed: 0,
      upserted: 0,
      errors: 0,
      errorDetails: []
    };

    try {
      JobLogger.info('ingest-forecasts', 'Fetching active beaches', { phase: 'setup' });
      
      // שלוף חופים פעילים עם קואורדינטות
      const beaches = await Beach.find(
        { 
          location: { $exists: true },
          'location.coordinates': { $exists: true, $ne: [] }
        },
        { 
          _id: 1, 
          name: 1, 
          'location.coordinates': 1 
        }
      ).lean();

      JobLogger.info('ingest-forecasts', 'Active beaches loaded', { 
        phase: 'beaches_loaded',
        beachCount: beaches.length 
      });

      // עבור כל חוף
      for (const beach of beaches) {
        try {
          stats.processed++;
          
          // חילוץ קואורדינטות (MongoDB GeoJSON format: [lng, lat])
          const coordinates = beach.location?.coordinates;
          if (!coordinates || coordinates.length < 2) {
            console.warn(`⚠️ Beach ${beach.name} has invalid coordinates, skipping`);
            stats.errors++;
            continue;
          }

          const [lng, lat] = coordinates;
          
          JobLogger.info('ingest-forecasts', 'Processing beach', { 
            phase: 'beach_processing',
            beachId: beach._id,
            beachName: beach.name,
            latitude: lat,
            longitude: lng
          });

          // קריאה ל-Open-Meteo (מחזיר 7 ימים, נסנן מקומית ל-0-2 שעות קדימה)
          const dtos = await openMeteo.fetchUnified(lat, lng, {});
          
          // סינון לחלון זמן 0-2 שעות קדימה (השעתיים הקרובות)
          const now = new Date();
          const windowStart = new Date(now.getTime()); // מעכשיו
          const windowEnd = new Date(now.getTime() + 2 * 60 * 60 * 1000);   // +2 שעות
          
          const filteredDtos = dtos.filter(dto => {
            const forecastTime = new Date(dto.forecastDate);
            return forecastTime >= windowStart && forecastTime <= windowEnd;
          });

          JobLogger.info('ingest-forecasts', 'Open-Meteo data received', { 
            phase: 'data_received',
            beachId: beach._id,
            beachName: beach.name,
            totalForecasts: dtos.length,
            filteredForecasts: filteredDtos.length,
            windowStart: windowStart.toISOString(),
            windowEnd: windowEnd.toISOString()
          });

          // Upsert כל DTO לפי אינדקס ייחודי
          let beachUpserted = 0;
          for (const dto of filteredDtos) {
            try {
              await SurfForecast.updateOne(
                { 
                  beachId: beach._id, 
                  forecastDate: dto.forecastDate, 
                  source: 'open-meteo' 
                },
                { 
                  $set: {
                    waveHeight: dto.waveHeight,
                    windSpeed: dto.windSpeed,
                    temperature: dto.temperature,
                    windDirectionDeg: dto.windDirection,
                    waveDirectionDeg: dto.waveDirection,
                    wavePeriodSec: dto.wavePeriod,
                    units: { 
                      waveHeight: 'm', 
                      windSpeed: 'km/h', 
                      temperature: '°C' 
                    },
                    ingestedAt: new Date(),
                    source: 'open-meteo'
                  }
                },
                { upsert: true }
              );
              beachUpserted++;
              stats.upserted++;
            } catch (upsertError) {
              console.error(`❌ Upsert failed for beach ${beach.name}, forecast ${dto.forecastDate}:`, upsertError.message);
              stats.errors++;
            }
          }

          JobLogger.info('ingest-forecasts', 'Beach processing completed', { 
            phase: 'beach_completed',
            beachId: beach._id,
            beachName: beach.name,
            upserted: beachUpserted,
            filteredForecasts: filteredDtos.length
          });

          // קצת המתנה בין חופים כדי לא להציף את Open-Meteo
          if (stats.processed % 5 === 0) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }

        } catch (beachError) {
          console.error(`❌ Error processing beach ${beach.name}:`, beachError.message);
          stats.errors++;
          stats.errorDetails.push({
            beach: beach.name,
            error: beachError.message
          });

          // אם Open-Meteo לא זמין - דלג למחזור הבא
          if (beachError.message.includes('timeout') || beachError.message.includes('ENOTFOUND')) {
            console.warn('🌐 External service unavailable, skipping to next cycle');
            break;
          }
        }
      }

      JobLogger.info('ingest-forecasts', 'Ingest completed successfully', { 
        phase: 'summary',
        processed: stats.processed,
        upserted: stats.upserted,
        errors: stats.errors,
        averageUpsertsPerBeach: stats.processed > 0 ? Math.round(stats.upserted / stats.processed) : 0
      });

      return stats;

    } catch (error) {
      console.error('💥 Critical error in runIngest:', error);
      stats.errors++;
      stats.errorDetails.push({
        beach: 'GLOBAL',
        error: error.message
      });
      throw error;
    }
  }

  /**
   * הערכת תחזיות שהתעדכנו לאחרונה
   */
  async evaluateRecentForecasts() {
    // כאן נוכל להוסיף לוגיק מתקדם יותר
    // לעת עתה, זה מחזיר סטטיסטיקות בסיסיות
    
    const SurfForecast = require('./models/SurfForecast');
    const Favourite = require('./models/Favourite');
    const User = require('./models/User');

    // מציאת תחזיות שהתעדכנו ב-24 שעות אחרונות
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentForecasts = await SurfForecast.find({
      updatedAt: { $gte: yesterday }
    }).lean();

    let evaluated = 0;
    let notifications = 0;

    // בדיקה מהירה של תנאים מסוכנים
    const dangerousWaveHeight = parseFloat(process.env.DANGEROUS_WAVE_M) || 2.5;
    const dangerousWindSpeed = parseFloat(process.env.DANGEROUS_WIND_KMH) || 45;

    for (const forecast of recentForecasts) {
      evaluated++;

      // בדיקת תנאים מסוכנים
      if (forecast.waveHeight >= dangerousWaveHeight || forecast.windSpeed >= dangerousWindSpeed) {
        // כאן נוכל ליצור התראות אזהרה
        console.log(`⚠️ Dangerous conditions detected at beach ${forecast.beachId}: wave=${forecast.waveHeight}m, wind=${forecast.windSpeed}km/h`);
      }
    }

    return { evaluated, notifications, dangerousConditions: 0 };
  }

  async stop() {
    if (!this.isRunning) return;

    console.log('🛑 Stopping Jobs Worker...');
    
    if (this.agenda) {
      await this.agenda.stop();
    }
    
    this.isRunning = false;
    console.log('✅ Jobs Worker stopped');
  }

  /**
   * בדיקת בריאות ה-worker
   */
  async healthCheck() {
    if (!this.isRunning) {
      return { status: 'stopped' };
    }

    try {
      const agendaStats = await this.agenda.getStats();
      
      return {
        status: 'healthy',
        uptime: process.uptime(),
        jobs: agendaStats
      };
    } catch (error) {
      return {
        status: 'error',
        error: error.message
      };
    }
  }
}

// יצירת instance וניהול אירועי shutdown
const jobsWorker = new JobsWorker();

// Graceful shutdown handlers
process.on('SIGTERM', async () => {
  console.log('📧 Received SIGTERM, stopping jobs worker...');
  await jobsWorker.stop();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('📧 Received SIGINT, stopping jobs worker...');
  await jobsWorker.stop();
  process.exit(0);
});

// הפעלת ה-worker
jobsWorker.start().catch((error) => {
  console.error('💥 Jobs Worker startup failed:', error);
  process.exit(1);
});

module.exports = jobsWorker;

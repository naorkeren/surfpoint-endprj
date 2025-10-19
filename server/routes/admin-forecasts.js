const router = require('express').Router();
const { connect } = require('../db');
const timerService = require('../services/timerService');
const forecastProcessor = require('../services/forecastProcessor');
const openMeteoService = require('../services/openMeteoService');
const proximityNotificationService = require('../services/proximityNotificationService');
const { authenticateToken, requireAdmin } = require('../authMiddleware');
const { successResponse, errorResponse } = require('../utils/validation');

// Import models and adapters
const Beach = require('../models/Beach');
const SurfForecast = require('../models/SurfForecast');
const OpenMeteoAdapter = require('../adapters/forecast/open-meteo');
const { produceForecastNotifications } = require('../utils/notificationProducer');

// מוודא חיבור למסד
connect().catch(console.error);

/**
 * POST /api/admin/forecasts/ingest-now
 * הפעלה ידנית מיידית של ingest לחוף ספציפי (ללא Auth לבדיקה)
 */
router.post('/ingest-now', async (req, res) => {
  try {
    const { beachId } = req.query;
    console.log('🚀 Manual ingest triggered for beach:', beachId);
    
    if (!beachId) {
      return res.status(400).json({ 
        ok: false, 
        error: { code: 'MISSING_BEACH_ID', message: 'beachId parameter required' }
      });
    }
    
    // מציאת החוף
    const beach = await Beach.findById(beachId).lean();
    if (!beach?.location?.coordinates) {
      return res.status(400).json({ 
        ok: false, 
        error: { code: 'NO_COORDS', message: 'Beach has no coordinates' }
      });
    }
    
    const [lng, lat] = beach.location.coordinates;
    console.log(`📍 Processing beach: ${beach.name} at ${lat}, ${lng}`);
    
    // קריאה ל-Open-Meteo
    const openMeteo = new OpenMeteoAdapter();
    const dtos = await openMeteo.fetchUnified(lat, lng, {});
    console.log(`📊 Received ${dtos.length} forecasts from Open-Meteo`);
    
    // Upsert הנתונים
    let upserts = 0;
    for (const f of dtos) {
      const q = { 
        beachId: beach._id, 
        forecastDate: f.forecastDate, 
        source: 'open-meteo' 
      };
      const u = {
        $set: {
          waveHeight: f.waveHeight,
          windSpeed: f.windSpeed,
          temperature: f.temperature,
          windDirectionDeg: f.windDirection,
          waveDirectionDeg: f.waveDirection,
          wavePeriodSec: f.wavePeriod,
          units: { 
            waveHeight: 'm', 
            windSpeed: 'km/h', 
            temperature: '°C' 
          },
          ingestedAt: new Date(),
          source: 'open-meteo'
        }
      };
      const r = await SurfForecast.updateOne(q, u, { upsert: true });
      if (r.upsertedCount || r.matchedCount) upserts++;
    }
    
    console.log(`✅ Upserted ${upserts} forecasts for beach ${beach.name}`);
    
    res.json({ 
      ok: true, 
      message: 'Ingest completed successfully',
      beachId: beach._id,
      beachName: beach.name,
      upserts,
      totalForecasts: dtos.length,
      sample: dtos?.slice(0, 3)
    });

  } catch (error) {
    console.error('POST /admin/forecasts/ingest-now error:', error);
    res.status(500).json({
      ok: false,
      error: { code: 'SERVER_ERROR', message: error.message }
    });
  }
});

/**
 * POST /api/admin/forecasts/refresh
 * הפעלה ידנית של עדכון תחזיות מ-Open-Meteo (Admin only)
 */
router.post('/refresh', authenticateToken, requireAdmin, async (req, res) => {
  try {
    console.log(`🔄 Admin ${req.user.name} initiated manual forecast refresh`);
    
    const result = await timerService.runForecastUpdateNow();
    
    const response = successResponse({
      message: 'Forecast refresh completed successfully',
      result
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('POST /admin/forecasts/refresh error:', error);
    const response = errorResponse(error.message, 'REFRESH_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * GET /api/admin/forecasts/status
 * קבלת סטטוס שירות התחזיות (Admin only)
 */
router.get('/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const timerStatus = timerService.getStatus();
    const processorHealth = await forecastProcessor.healthCheck();
    const openMeteoHealth = await openMeteoService.healthCheck();

    const response = successResponse({
      timer: timerStatus,
      processor: processorHealth,
      openMeteo: openMeteoHealth,
      timestamp: new Date().toISOString()
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('GET /admin/forecasts/status error:', error);
    const response = errorResponse(error.message, 'STATUS_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * POST /api/admin/forecasts/timer/start
 * הפעלת שירות הטיימר (Admin only)
 */
router.post('/timer/start', authenticateToken, requireAdmin, async (req, res) => {
  try {
    timerService.start();
    
    const response = successResponse({
      message: 'Timer service started successfully',
      status: timerService.getStatus()
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('POST /admin/forecasts/timer/start error:', error);
    const response = errorResponse(error.message, 'TIMER_START_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * POST /api/admin/forecasts/timer/stop
 * עצירת שירות הטיימר (Admin only)
 */
router.post('/timer/stop', authenticateToken, requireAdmin, async (req, res) => {
  try {
    timerService.stop();
    
    const response = successResponse({
      message: 'Timer service stopped successfully',
      status: timerService.getStatus()
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('POST /admin/forecasts/timer/stop error:', error);
    const response = errorResponse(error.message, 'TIMER_STOP_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * GET /api/admin/forecasts/open-meteo/test
 * בדיקת חיבור ל-Open-Meteo APIs (Admin only)
 */
router.get('/open-meteo/test', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // קואורדינטות תל אביב לבדיקה
    const testLat = 32.0853;
    const testLng = 34.7818;
    
    console.log(`🧪 Testing Open-Meteo APIs with coordinates: ${testLat}, ${testLng}`);
    
    const combinedData = await openMeteoService.getCombinedForecastData(testLat, testLng);
    
    const response = successResponse({
      message: 'Open-Meteo APIs test successful',
      testLocation: { lat: testLat, lng: testLng },
      forecastCount: combinedData.length,
      sampleForecast: combinedData.length > 0 ? combinedData[0] : null,
      health: await openMeteoService.healthCheck()
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('GET /admin/forecasts/open-meteo/test error:', error);
    const response = errorResponse(error.message, 'OPEN_METEO_TEST_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * POST /api/admin/forecasts/proximity/process
 * הפעלה ידנית של בדיקת קרבה לכל המשתמשים (Admin only)
 */
router.post('/proximity/process', authenticateToken, requireAdmin, async (req, res) => {
  try {
    console.log(`📍 Admin ${req.user.name} initiated manual proximity processing`);
    
    const result = await proximityNotificationService.processAllUsersProximity();
    
    const response = successResponse({
      message: 'Proximity processing completed successfully',
      result
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('POST /admin/forecasts/proximity/process error:', error);
    const response = errorResponse(error.message, 'PROXIMITY_PROCESS_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * POST /api/admin/forecasts/proximity/cleanup
 * ניקוי התראות קרבה ישנות (Admin only)
 */
router.post('/proximity/cleanup', authenticateToken, requireAdmin, async (req, res) => {
  try {
    console.log(`🧹 Admin ${req.user.name} initiated proximity notifications cleanup`);
    
    const deletedCount = await proximityNotificationService.cleanupOldProximityNotifications();
    
    const response = successResponse({
      message: 'Proximity notifications cleanup completed',
      deletedCount
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('POST /admin/forecasts/proximity/cleanup error:', error);
    const response = errorResponse(error.message, 'PROXIMITY_CLEANUP_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * GET /api/admin/forecasts/proximity/health
 * בדיקת בריאות שירות התראות הקרבה (Admin only)
 */
router.get('/proximity/health', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const health = await proximityNotificationService.healthCheck();
    
    const response = successResponse(health);
    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('GET /admin/forecasts/proximity/health error:', error);
    const response = errorResponse(error.message, 'PROXIMITY_HEALTH_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * GET /api/admin/forecasts/debug-notifications
 * בדיקת מצב התראות (לבדיקה)
 */
router.get('/debug-notifications', async (req, res) => {
  try {
    const { email } = req.query;
    
    if (!email) {
      return res.status(400).json({ 
        ok: false, 
        error: 'email parameter required (e.g. ?email=nana@gigi.com)' 
      });
    }
    
    const User = require('../models/User');
    const Favourite = require('../models/Favourite');
    const Notification = require('../models/Notification');
    
    // מצא משתמש
    const user = await User.findOne({ email }).lean();
    if (!user) {
      return res.json({ ok: false, error: 'User not found' });
    }
    
    // מצא מועדפים
    const favourites = await Favourite.find({ userId: user._id })
      .populate('beachId', 'name')
      .lean();
    
    // מצא תחזיות בשעתיים הקרובות לחופים המועדפים
    const now = new Date();
    const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    
    const beachIds = favourites.map(f => f.beachId._id);
    
    const upcomingForecasts = await SurfForecast.find({
      beachId: { $in: beachIds },
      forecastDate: { $gte: now, $lte: twoHoursFromNow }
    })
    .populate('beachId', 'name')
    .lean();
    
    // מצא התראות קיימות
    const notifications = await Notification.find({ userId: user._id })
      .populate('beachId', 'name')
      .sort({ dateSent: -1 })
      .limit(10)
      .lean();
    
    return res.json({
      ok: true,
      data: {
        user: {
          email: user.email,
          fullName: user.fullName,
          preferences: user.preferences
        },
        favouriteBeaches: favourites.map(f => ({
          id: f.beachId._id,
          name: f.beachId.name,
          addedAt: f.addedAt
        })),
        upcomingForecasts: upcomingForecasts.map(f => ({
          beach: f.beachId.name,
          forecastDate: f.forecastDate,
          waveHeight: f.waveHeight,
          windSpeed: f.windSpeed,
          temperature: f.temperature
        })),
        recentNotifications: notifications.map(n => ({
          beach: n.beachId?.name,
          message: n.message,
          type: n.type,
          dateSent: n.dateSent,
          isRead: n.isRead
        })),
        stats: {
          favouritesCount: favourites.length,
          upcomingForecastsCount: upcomingForecasts.length,
          notificationsCount: notifications.length
        }
      }
    });
    
  } catch (error) {
    console.error('Debug error:', error);
    return res.status(500).json({ 
      ok: false, 
      error: error.message 
    });
  }
});

/**
 * POST /api/admin/forecasts/evaluate-now
 * הפעלה ידנית של בדיקת תנאים והתראות (לבדיקה)
 */
router.post('/evaluate-now', async (req, res) => {
  try {
    console.log('🔔 Manual evaluate triggered');
    
    // חלון זמן: השעתיים הקרובות
    const now = new Date();
    const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    
    console.log(`⏰ Looking for forecasts between ${now.toISOString()} and ${twoHoursFromNow.toISOString()}`);
    
    // שליפת כל התחזיות בטווח 0-2 שעות
    const forecasts = await SurfForecast.find({
      forecastDate: { 
        $gte: now,
        $lte: twoHoursFromNow
      }
    })
    .populate('beachId', 'name')
    .lean();
    
    console.log(`📊 Found ${forecasts.length} forecasts in next 2 hours`);
    
    let created = 0;
    let skipped = 0;
    let errors = 0;
    
    // עיבוד כל תחזית
    for (const forecast of forecasts) {
      try {
        if (!forecast.beachId) {
          console.log(`⚠️ Skipping forecast without beach`);
          skipped++;
          continue;
        }
        
        console.log(`🔍 Evaluating ${forecast.beachId.name} - wave: ${forecast.waveHeight}m, wind: ${forecast.windSpeed}km/h, temp: ${forecast.temperature}°C`);
        
        const result = await produceForecastNotifications(
          forecast.beachId._id,
          forecast.beachId.name,
          {
            waveHeight: forecast.waveHeight,
            windSpeed: forecast.windSpeed,
            temperature: forecast.temperature,
            windDirection: forecast.windDirectionDeg,
            forecastDate: forecast.forecastDate
          }
        );
        
        if (result && result.created > 0) {
          created += result.created;
          console.log(`✅ Created ${result.created} notifications for ${forecast.beachId.name}`);
        } else {
          skipped += (result?.skipped || 1);
          console.log(`⏭️ Skipped ${forecast.beachId.name} - no matching preferences or duplicate`);
        }
        
      } catch (error) {
        console.error(`❌ Error evaluating forecast:`, error.message);
        errors++;
      }
    }
    
    const summary = {
      totalForecasts: forecasts.length,
      created,
      skipped,
      errors,
      timeWindow: {
        from: now.toISOString(),
        to: twoHoursFromNow.toISOString()
      }
    };
    
    console.log(`📈 Evaluate Summary:`, summary);
    
    return res.json({ 
      ok: true, 
      message: 'Evaluation completed',
      data: summary
    });
    
  } catch (error) {
    console.error('💥 Evaluate error:', error);
    return res.status(500).json({ 
      ok: false, 
      error: { code: 'SERVER_ERROR', message: error.message }
    });
  }
});

module.exports = router;

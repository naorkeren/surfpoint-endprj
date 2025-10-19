const express = require('express');
const router = express.Router();
const SurfForecast = require('../models/SurfForecast');
const { authenticateToken, requireAdmin } = require('../authMiddleware');
const { 
  isValidObjectId, 
  validateForecastData, 
  successResponse, 
  errorResponse 
} = require('../utils/validation');
const { produceForecastNotifications } = require('../utils/notificationProducer');

// GET /api/forecasts?beachId=&from=&to=&limit= – החזרה לפי חוף וטווח זמנים
router.get('/', async (req, res) => {
  try {
    const { beachId, from, to, limit = 50 } = req.query;
    
    let query = {};
    
    // אימות beachId
    if (beachId) {
      if (!isValidObjectId(beachId)) {
        const response = errorResponse('Invalid beachId format');
        return res.status(response.status).json(response.body);
      }
      query.beachId = beachId;
    }
    
    // טווח זמנים
    if (from || to) {
      query.forecastDate = {};
      if (from) query.forecastDate.$gte = new Date(from);
      if (to) query.forecastDate.$lte = new Date(to);
    }
    
    const forecasts = await SurfForecast.find(query)
      .sort({ forecastDate: -1 })
      .limit(parseInt(limit))
      .populate('beachId', 'name location');
    
    const response = successResponse(forecasts);
    res.status(response.status).json(response.body);
  } catch (error) {
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// GET /api/forecasts/latest?beachId= – האחרונה לחוף
router.get('/latest', async (req, res) => {
  try {
    const { beachId } = req.query;
    
    if (!beachId) {
      const response = errorResponse('beachId is required');
      return res.status(response.status).json(response.body);
    }
    
    if (!isValidObjectId(beachId)) {
      const response = errorResponse('Invalid beachId format');
      return res.status(response.status).json(response.body);
    }
    
    const forecast = await SurfForecast.findOne({ 
      beachId,
      forecastDate: { $lte: new Date() }
    })
      .sort({ forecastDate: -1 })
      .populate('beachId', 'name location');
    
    if (!forecast) {
      const response = errorResponse('No forecast found for this beach', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }
    
    const response = successResponse(forecast);
    res.status(response.status).json(response.body);
  } catch (error) {
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// GET /api/forecasts/compare?beachId=&hours=3,6 – השוואת שעות אחורה עם חישובי דלתא
router.get('/compare', async (req, res) => {
  try {
    const { beachId, hours } = req.query;
    
    if (!beachId) {
      const response = errorResponse('beachId is required');
      return res.status(response.status).json(response.body);
    }
    
    if (!isValidObjectId(beachId)) {
      const response = errorResponse('Invalid beachId format');
      return res.status(response.status).json(response.body);
    }
    
    if (!hours) {
      const response = errorResponse('hours parameter is required (e.g., 3,6)');
      return res.status(response.status).json(response.body);
    }
    
    // חישוב nowRef - זמן ייחוס מהתחזית העדכנית ביותר
    const latest = await SurfForecast.findOne({ beachId })
      .sort({ forecastDate: -1 })
      .lean();
    
    const nowRef = latest ? new Date(latest.forecastDate) : new Date();
    
    const hoursArray = hours.split(',').map(h => {
      const parsed = parseInt(h.trim());
      if (isNaN(parsed) || parsed < 0) {
        throw new Error(`Invalid hour value: ${h}. Must be positive number.`);
      }
      return parsed;
    });
    
    const comparisons = {};
    let hasPartialData = false;
    
    // עבור כל שעה, מצא את הרשומה הקרובה ביותר
    for (const hour of hoursArray) {
      const targetTime = new Date(nowRef.getTime() - hour * 60 * 60 * 1000);
      
      const pastForecast = await SurfForecast.findOne({
        beachId,
        forecastDate: { $lte: targetTime }
      })
      .sort({ forecastDate: -1 })
      .lean();
      
      if (pastForecast && latest) {
        // חישוב דלתות
        const waveHeightDelta = latest.waveHeight - pastForecast.waveHeight;
        const windSpeedDelta = latest.windSpeed - pastForecast.windSpeed;
        const temperatureDelta = latest.temperature && pastForecast.temperature 
          ? latest.temperature - pastForecast.temperature 
          : null;
        
        comparisons[`${hour}h`] = {
          hour,
          reference: {
            date: pastForecast.forecastDate,
            waveHeight: pastForecast.waveHeight,
            windSpeed: pastForecast.windSpeed,
            temperature: pastForecast.temperature
          },
          current: {
            date: latest.forecastDate,
            waveHeight: latest.waveHeight,
            windSpeed: latest.windSpeed,
            temperature: latest.temperature
          },
          deltas: {
            waveHeight: {
              value: waveHeightDelta,
              direction: waveHeightDelta > 0 ? 'up' : waveHeightDelta < 0 ? 'down' : 'same',
              percentage: pastForecast.waveHeight > 0 ? Math.round((waveHeightDelta / pastForecast.waveHeight) * 100) : 0
            },
            windSpeed: {
              value: windSpeedDelta,
              direction: windSpeedDelta > 0 ? 'up' : windSpeedDelta < 0 ? 'down' : 'same',
              percentage: pastForecast.windSpeed > 0 ? Math.round((windSpeedDelta / pastForecast.windSpeed) * 100) : 0
            },
            temperature: temperatureDelta !== null ? {
              value: temperatureDelta,
              direction: temperatureDelta > 0 ? 'up' : temperatureDelta < 0 ? 'down' : 'same',
              percentage: pastForecast.temperature > 0 ? Math.round((temperatureDelta / pastForecast.temperature) * 100) : 0
            } : null
          },
          timeDiff: {
            requested: hour,
            actual: Math.round((nowRef.getTime() - pastForecast.forecastDate.getTime()) / (1000 * 60 * 60) * 10) / 10
          }
        };
      } else {
        // נתון חסר - סמן כחלקי
        hasPartialData = true;
        comparisons[`${hour}h`] = {
          hour,
          missing: true,
          reason: !pastForecast ? 'No historical data available' : 'No current data available'
        };
      }
    }
    
    const responseData = {
      beachId,
      beachName: latest?.beachId?.name || 'Unknown Beach',
      nowRef,
      partial: hasPartialData,
      comparisons,
      meta: {
        latestForecastDate: latest?.forecastDate || null,
        requestedHours: hoursArray,
        availableComparisons: Object.keys(comparisons).filter(key => !comparisons[key].missing).length,
        totalRequested: hoursArray.length
      }
    };
    
    const response = successResponse(responseData);
    res.status(response.status).json(response.body);
  } catch (error) {
    console.error('Compare forecast error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// POST /api/forecasts – Admin בלבד
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { beachId, waveHeight, waveDirection, windSpeed, windDirection, temperature, swellPeriod, hourBlockStart, forecastDate } = req.body;
    
    if (!beachId || waveHeight === undefined || hourBlockStart === undefined) {
      const response = errorResponse('beachId, waveHeight and hourBlockStart are required');
      return res.status(response.status).json(response.body);
    }
    
    if (!isValidObjectId(beachId)) {
      const response = errorResponse('Invalid beachId format');
      return res.status(response.status).json(response.body);
    }
    
    // ולידציה של נתוני התחזית
    const validation = validateForecastData({
      waveHeight, waveDirection, windSpeed, windDirection, temperature, swellPeriod
    });
    
    if (!validation.valid) {
      const response = errorResponse(validation.errors.join(', '));
      return res.status(response.status).json(response.body);
    }
    
    const forecast = new SurfForecast({
      beachId,
      ...validation.data,
      hourBlockStart,
      forecastDate: forecastDate ? new Date(forecastDate) : new Date()
    });
    
    await forecast.save();
    await forecast.populate('beachId', 'name location');
    
    // Producer Hook - יצירת התראות אידיאליות
    try {
      const notificationResult = await produceForecastNotifications(
        beachId, 
        {
          waveHeight: forecast.waveHeight,
          windSpeed: forecast.windSpeed,
          temperature: forecast.temperature
        }, 
        false // isUpdate
      );
      console.log(`🔔 Notification hook result:`, notificationResult);
    } catch (notifError) {
      console.error('⚠️ Notification hook failed (non-blocking):', notifError);
      // לא עוצרים את הפעולה אם ההתראות נכשלות
    }
    
    const response = successResponse(forecast, 201);
    res.status(response.status).json(response.body);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const response = errorResponse(error.message);
      return res.status(response.status).json(response.body);
    }
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// PUT /api/forecasts/:id – Admin בלבד
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!isValidObjectId(id)) {
      const response = errorResponse('Invalid forecast ID format');
      return res.status(response.status).json(response.body);
    }
    
    // ולידציה של נתוני התחזית
    const validation = validateForecastData(req.body);
    
    if (!validation.valid) {
      const response = errorResponse(validation.errors.join(', '));
      return res.status(response.status).json(response.body);
    }
    
    const forecast = await SurfForecast.findByIdAndUpdate(id, validation.data, { 
      new: true, 
      runValidators: true 
    }).populate('beachId', 'name location');
    
    if (!forecast) {
      const response = errorResponse('Forecast not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }
    
    // Producer Hook - יצירת התראות אידיאליות (עדכון משמעותי)
    try {
      const notificationResult = await produceForecastNotifications(
        forecast.beachId._id, 
        {
          waveHeight: forecast.waveHeight,
          windSpeed: forecast.windSpeed,
          temperature: forecast.temperature
        }, 
        true // isUpdate
      );
      console.log(`🔔 Notification hook result (update):`, notificationResult);
    } catch (notifError) {
      console.error('⚠️ Notification hook failed (non-blocking):', notifError);
      // לא עוצרים את הפעולה אם ההתראות נכשלות
    }
    
    const response = successResponse(forecast);
    res.status(response.status).json(response.body);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const response = errorResponse(error.message);
      return res.status(response.status).json(response.body);
    }
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// DELETE /api/forecasts/:id – Admin בלבד
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!isValidObjectId(id)) {
      const response = errorResponse('Invalid forecast ID format');
      return res.status(response.status).json(response.body);
    }
    
    const forecast = await SurfForecast.findByIdAndDelete(id);
    
    if (!forecast) {
      const response = errorResponse('Forecast not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }
    
    res.status(204).send(); // 204 No Content for DELETE success
  } catch (error) {
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

module.exports = router;

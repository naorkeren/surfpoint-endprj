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
    
    const forecast = await SurfForecast.findOne({ beachId })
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

// GET /api/forecasts/compare?beachId=&hours=3,6 – השוואת 3/6 שעות אחורה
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
    
    const hoursArray = hours.split(',').map(h => parseInt(h.trim()));
    const results = {};
    
    for (const hour of hoursArray) {
      const timeAgo = new Date(Date.now() - hour * 60 * 60 * 1000);
      const forecast = await SurfForecast.findOne({
        beachId,
        forecastDate: { $lte: timeAgo }
      })
      .sort({ forecastDate: -1 })
      .populate('beachId', 'name location');
      
      results[`${hour}h_ago`] = forecast;
    }
    
    // הוספת התחזית הנוכחית להשוואה
    const current = await SurfForecast.findOne({ beachId })
      .sort({ forecastDate: -1 })
      .populate('beachId', 'name location');
    
    results.current = current;
    
    const response = successResponse(results);
    res.status(response.status).json(response.body);
  } catch (error) {
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// POST /api/forecasts – Admin בלבד
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { beachId, waveHeight, waveDirection, windSpeed, windDirection, temperature, swellPeriod } = req.body;
    
    if (!beachId || waveHeight === undefined) {
      const response = errorResponse('beachId and waveHeight are required');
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
      forecastDate: new Date()
    });
    
    await forecast.save();
    await forecast.populate('beachId', 'name location');
    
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

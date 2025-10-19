const router = require('express').Router();
const { connect } = require('../db');
const User = require('../models/User');
const gpsProximityService = require('../services/gpsProximityService');
const { authenticateToken } = require('../authMiddleware');
const { isValidObjectId, successResponse, errorResponse } = require('../utils/validation');

// מוודא חיבור למסד
connect().catch(console.error);

/**
 * GET /api/proximity/beaches/nearby
 * חיפוש חופים קרובים לפי GPS (לא דורש התחברות)
 */
router.get('/beaches/nearby', async (req, res) => {
  try {
    const { lat, lng, radius = 5 } = req.query;

    // ולידציה
    if (!lat || !lng) {
      const response = errorResponse('lat and lng parameters are required', 'MISSING_COORDINATES', 400);
      return res.status(response.status).json(response.body);
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);

    if (!gpsProximityService.isValidCoordinate(latitude, longitude)) {
      const response = errorResponse('Invalid coordinates', 'INVALID_COORDINATES', 400);
      return res.status(response.status).json(response.body);
    }

    // חיפוש חופים קרובים
    const nearbyBeaches = await gpsProximityService.findNearbyBeaches(
      latitude, 
      longitude, 
      parseFloat(radius) || 5
    );

    // עיצוב התגובה
    const formattedBeaches = nearbyBeaches.map(beach => ({
      beachId: beach._id,
      name: beach.name,
      location: beach.location,
      region: beach.region,
      description: beach.description,
      distance: Math.round(beach.distance * 100) / 100, // 2 דיגיטים אחרי הנקודה
      coordinates: beach.coordinates,
      hasCamera: !!beach.hasCamera
    }));

    const response = successResponse({
      userLocation: { lat: latitude, lng: longitude },
      radius: parseFloat(radius) || 5,
      beaches: formattedBeaches,
      count: formattedBeaches.length
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('GET /proximity/beaches/nearby error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * GET /api/proximity/stats
 * סטטיסטיקות קרבה לחופים (לא דורש התחברות)
 */
router.get('/stats', async (req, res) => {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      const response = errorResponse('lat and lng parameters are required', 'MISSING_COORDINATES', 400);
      return res.status(response.status).json(response.body);
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);

    if (!gpsProximityService.isValidCoordinate(latitude, longitude)) {
      const response = errorResponse('Invalid coordinates', 'INVALID_COORDINATES', 400);
      return res.status(response.status).json(response.body);
    }

    const stats = await gpsProximityService.getProximityStats(latitude, longitude);

    const response = successResponse(stats);
    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('GET /proximity/stats error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * GET /api/proximity/beach/:beachId/check
 * בדיקת קרבה לחוף ספציפי (לא דורש התחברות)
 */
router.get('/beach/:beachId/check', async (req, res) => {
  try {
    const { beachId } = req.params;
    const { lat, lng, radius = 5 } = req.query;

    // ולידציה
    if (!isValidObjectId(beachId)) {
      const response = errorResponse('Invalid beach ID', 'INVALID_BEACH_ID', 400);
      return res.status(response.status).json(response.body);
    }

    if (!lat || !lng) {
      const response = errorResponse('lat and lng parameters are required', 'MISSING_COORDINATES', 400);
      return res.status(response.status).json(response.body);
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);

    if (!gpsProximityService.isValidCoordinate(latitude, longitude)) {
      const response = errorResponse('Invalid coordinates', 'INVALID_COORDINATES', 400);
      return res.status(response.status).json(response.body);
    }

    const proximityResult = await gpsProximityService.checkBeachProximity(
      latitude, 
      longitude, 
      beachId, 
      parseFloat(radius) || 5
    );

    const response = successResponse(proximityResult);
    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('GET /proximity/beach/:beachId/check error:', error);
    
    if (error.message === 'Beach not found') {
      const response = errorResponse('Beach not found', 'BEACH_NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * POST /api/proximity/users/me/location
 * עדכון מיקום המשתמש (דורש התחברות)
 */
router.post('/users/me/location', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { latitude, longitude, allowProximityNotifications = false, proximityRadius = 5 } = req.body;

    // ולידציה
    if (latitude === undefined || longitude === undefined) {
      const response = errorResponse('latitude and longitude are required', 'MISSING_COORDINATES', 400);
      return res.status(response.status).json(response.body);
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (!gpsProximityService.isValidCoordinate(lat, lng)) {
      const response = errorResponse('Invalid coordinates', 'INVALID_COORDINATES', 400);
      return res.status(response.status).json(response.body);
    }

    // ולידציה של רדיוס
    const radius = gpsProximityService.validateRadius(proximityRadius);

    // עדכון מיקום המשתמש
    const user = await User.findByIdAndUpdate(
      userId,
      {
        'location.lastLocation': {
          latitude: lat,
          longitude: lng
        },
        'location.lastLocationUpdatedAt': new Date(),
        'location.proximityRadius': radius,
        'location.allowProximityNotifications': allowProximityNotifications
      },
      { new: true, select: 'location' }
    );

    if (!user) {
      const response = errorResponse('User not found', 'USER_NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    // חיפוש חופים קרובים עבור התגובה
    const nearbyBeaches = await gpsProximityService.findNearbyBeaches(lat, lng, radius, { limit: 5 });

    const response = successResponse({
      location: user.location,
      nearbyBeaches: nearbyBeaches.map(beach => ({
        beachId: beach._id,
        name: beach.name,
        distance: Math.round(beach.distance * 100) / 100
      }))
    }, 200);

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('POST /proximity/users/me/location error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * GET /api/proximity/users/me/location
 * קבלת מיקום המשתמש הנוכחי (דורש התחברות)
 */
router.get('/users/me/location', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId, 'location').lean();
    if (!user) {
      const response = errorResponse('User not found', 'USER_NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    // אם יש מיקום שמור, הצג גם חופים קרובים
    let nearbyBeaches = [];
    if (user.location && user.location.lastLocation) {
      const { latitude, longitude } = user.location.lastLocation;
      const radius = user.location.proximityRadius || 5;
      
      if (gpsProximityService.isValidCoordinate(latitude, longitude)) {
        nearbyBeaches = await gpsProximityService.findNearbyBeaches(latitude, longitude, radius, { limit: 5 });
      }
    }

    const response = successResponse({
      location: user.location || null,
      nearbyBeaches: nearbyBeaches.map(beach => ({
        beachId: beach._id,
        name: beach.name,
        distance: Math.round(beach.distance * 100) / 100
      }))
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('GET /proximity/users/me/location error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * DELETE /api/proximity/users/me/location
 * מחיקת מיקום המשתמש (דורש התחברות)
 */
router.delete('/users/me/location', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findByIdAndUpdate(
      userId,
      {
        $unset: {
          'location.lastLocation': '',
          'location.lastLocationUpdatedAt': ''
        },
        'location.allowProximityNotifications': false
      },
      { new: true, select: 'location' }
    );

    if (!user) {
      const response = errorResponse('User not found', 'USER_NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    const response = successResponse({
      message: 'Location cleared successfully',
      location: user.location
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('DELETE /proximity/users/me/location error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

/**
 * GET /api/proximity/health
 * בדיקת בריאות שירות הקרבה
 */
router.get('/health', async (req, res) => {
  try {
    const health = await gpsProximityService.healthCheck();
    
    const response = successResponse(health);
    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('GET /proximity/health error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

module.exports = router;

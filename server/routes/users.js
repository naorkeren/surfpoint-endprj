const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { authenticateToken } = require('../authMiddleware');
const { validateText, successResponse, errorResponse } = require('../utils/validation');

// Default preferences for surf conditions
const PREF_DEFAULTS = {
  waveHeight: { min: 0.5, max: 3.5, any: false },
  windDirectionDeg: { value: 0, any: true },
  wavePeriodSec: { min: 6, max: 16, any: true }
};

// GET /api/users/me – פרטי המשתמש המחובר (ללא passwordHash)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId).select('-passwordHash');
    
    if (!user) {
      const response = errorResponse('User not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }
    
    // Merge user preferences with defaults
    const preferences = { ...PREF_DEFAULTS, ...user.preferences };
    const userData = {
      ...user.toObject(),
      preferences
    };
    
    const response = successResponse(userData);
    res.status(response.status).json(response.body);
  } catch (error) {
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// Validation function for preferences
function validatePreferences(preferences) {
  const errors = [];
  
  // בדיקת גובה גלים
  if (preferences.waveHeight && !preferences.waveHeight.any) {
    const { min, max } = preferences.waveHeight;
    if (min < 0.5 || min > 3.5 || max < 0.5 || max > 3.5 || min >= max) {
      errors.push('Wave height must be between 0.5-3.5m with min < max');
    }
  }
  
  // בדיקת כיוון רוח
  if (preferences.windDirectionDeg && !preferences.windDirectionDeg.any) {
    const { value } = preferences.windDirectionDeg;
    if (value < 0 || value > 360) {
      errors.push('Wind direction must be between 0-360 degrees');
    }
  }
  
  // בדיקת תקופת גלים
  if (preferences.wavePeriodSec && !preferences.wavePeriodSec.any) {
    const { min, max } = preferences.wavePeriodSec;
    if (min < 6 || min > 16 || max < 6 || max > 16 || min >= max) {
      errors.push('Wave period must be between 6-16 seconds with min < max');
    }
  }
  
  return { valid: errors.length === 0, errors };
}

// PUT /api/users/me – עדכון fullName ו-preferences
router.put('/me', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { fullName, preferences } = req.body;
    
    const updateData = {};
    
    // Validate fullName if provided
    if (fullName !== undefined) {
      const nameValidation = validateText(fullName, 1, 100, 'fullName');
      if (!nameValidation.valid) {
        const response = errorResponse(nameValidation.error, 'VALIDATION_ERROR', 400);
        return res.status(response.status).json(response.body);
      }
      updateData.fullName = nameValidation.value;
    }
    
    // Validate and process preferences if provided
    if (preferences) {
      const prefValidation = validatePreferences(preferences);
      if (!prefValidation.valid) {
        const response = errorResponse(prefValidation.errors.join('; '), 'VALIDATION_ERROR', 400);
        return res.status(response.status).json(response.body);
      }
      
      // Merge with defaults and set updatedAt
      const mergedPreferences = { ...PREF_DEFAULTS, ...preferences };
      mergedPreferences.updatedAt = new Date();
      updateData.preferences = mergedPreferences;
    }
    
    const user = await User.findByIdAndUpdate(
      userId, 
      updateData, 
      { new: true, runValidators: true }
    ).select('-passwordHash');
    
    if (!user) {
      const response = errorResponse('User not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }
    
    // Ensure preferences are included with defaults
    const userData = {
      ...user.toObject(),
      preferences: { ...PREF_DEFAULTS, ...user.preferences }
    };
    
    const response = successResponse(userData);
    res.status(response.status).json(response.body);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const response = errorResponse(error.message, 'VALIDATION_ERROR', 400);
      return res.status(response.status).json(response.body);
    }
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// PUT /api/users/me/password – currentPassword + newPassword
router.put('/me/password', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      const response = errorResponse('currentPassword and newPassword are required');
      return res.status(response.status).json(response.body);
    }
    
    // ולידציה של הסיסמה החדשה
    const passwordValidation = validateText(newPassword, 6, 100, 'newPassword');
    if (!passwordValidation.valid) {
      const response = errorResponse(passwordValidation.error);
      return res.status(response.status).json(response.body);
    }
    
    // מציאת המשתמש עם הסיסמה המוצפנת
    const user = await User.findById(userId);
    
    if (!user) {
      const response = errorResponse('User not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }
    
    // בדיקת הסיסמה הנוכחית
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    
    if (!isCurrentPasswordValid) {
      const response = errorResponse('Current password is incorrect', 'UNAUTHORIZED', 401);
      return res.status(response.status).json(response.body);
    }
    
    // הצפנת הסיסמה החדשה
    const saltRounds = +process.env.SALT_ROUNDS || 10;
    const newPasswordHash = await bcrypt.hash(passwordValidation.value, saltRounds);
    
    // עדכון הסיסמה במסד הנתונים
    await User.findByIdAndUpdate(userId, { passwordHash: newPasswordHash });
    
    const response = successResponse({ message: 'Password updated successfully' });
    res.status(response.status).json(response.body);
  } catch (error) {
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// POST /api/users/me/location – עדכון מיקום משתמש לטובת GPS "חוף קרוב"
router.post('/me/location', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { lat, lng, accuracy } = req.body;

    // ולידציה של קואורדינטות
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      const response = errorResponse('lat and lng must be numbers', 'INVALID_COORDINATES', 400);
      return res.status(response.status).json(response.body);
    }

    if (lat < -90 || lat > 90) {
      const response = errorResponse('lat must be between -90 and 90', 'INVALID_LATITUDE', 400);
      return res.status(response.status).json(response.body);
    }

    if (lng < -180 || lng > 180) {
      const response = errorResponse('lng must be between -180 and 180', 'INVALID_LONGITUDE', 400);
      return res.status(response.status).json(response.body);
    }

    // ולידציה אופציונלית של accuracy
    if (accuracy !== undefined && (typeof accuracy !== 'number' || accuracy < 0)) {
      const response = errorResponse('accuracy must be a positive number', 'INVALID_ACCURACY', 400);
      return res.status(response.status).json(response.body);
    }

    // מציאת המשתמש ועדכון מיקום
    const user = await User.findById(userId);
    if (!user) {
      const response = errorResponse('User not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    // עדכון המיקום בפורמט GeoJSON
    user.location = user.location || {};
    user.location.lastLocation = {
      latitude: lat,
      longitude: lng
    };
    user.location.lastLocationUpdatedAt = new Date();

    // שמירת accuracy אם סופק
    if (accuracy !== undefined) {
      user.location.lastLocationAccuracy = accuracy;
    }

    await user.save();

    console.log(`📍 Updated location for user ${user.email}: (${lat.toFixed(4)}, ${lng.toFixed(4)})`);

    const response = successResponse({ 
      message: 'Location updated successfully',
      location: {
        latitude: lat,
        longitude: lng,
        accuracy: accuracy,
        updatedAt: user.location.lastLocationUpdatedAt
      }
    });
    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('Error updating user location:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

module.exports = router;

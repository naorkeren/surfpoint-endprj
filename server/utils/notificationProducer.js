const Notification = require('../models/Notification');
const Favourite = require('../models/Favourite');
const User = require('../models/User');
const idealConditionsEvaluator = require('../services/idealConditionsEvaluator');

// Default bucket hours from environment or 3 hours
const NOTIF_BUCKET_HOURS = parseInt(process.env.NOTIF_BUCKET_HOURS) || 3;

/**
 * יצירת bucket string בפורמט YYYYMMDDHH מעוגל לפי NOTIF_BUCKET_HOURS
 */
function createBucket(date = new Date()) {
  const d = new Date(date);
  const bucketHour = Math.floor(d.getHours() / NOTIF_BUCKET_HOURS) * NOTIF_BUCKET_HOURS;
  d.setHours(bucketHour, 0, 0, 0);
  
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hour = String(d.getHours()).padStart(2, '0');
  
  return `${year}${month}${day}${hour}`;
}

/**
 * בדיקה אם תחזית תואמת להעדפות משתמש (באמצעות IdealConditionsEvaluator)
 */
function matchesUserPreferences(forecastData, userPreferences) {
  if (!userPreferences) return { 
    isMatch: true, 
    message: 'No preferences set',
    score: 100,
    isPerfectMatch: true
  };
  
  const evaluation = idealConditionsEvaluator.evaluateConditions(forecastData, userPreferences);
  
  return {
    isMatch: evaluation.isIdeal,
    message: evaluation.reason,
    score: evaluation.score,
    isPerfectMatch: evaluation.isPerfectMatch,
    details: evaluation.matchDetails
  };
}

/**
 * יצירת הודעת התראה אידיאלית (באמצעות IdealConditionsEvaluator)
 */
function createIdealMessage(beachName, forecastData, matchResult) {
  return idealConditionsEvaluator.createNotificationMessage(beachName, forecastData, {
    isIdeal: matchResult.isMatch,
    isPerfectMatch: matchResult.isPerfectMatch,
    score: matchResult.score
  });
}

/**
 * Producer Hook - נקרא אחרי יצירה/עדכון של תחזית
 */
async function produceForecastNotifications(beachId, beachName, forecastData) {
  try {
    console.log(`🔔 Producer Hook: Starting notification process for beach ${beachName}`);
    
    // יצירת bucket לדה-דופ
    const bucket = createBucket();
    
    // מציאת כל המשתמשים שיש להם את החוף במועדפים
    const favourites = await Favourite.find({ beachId })
      .populate('userId', 'preferences fullName')
      .lean();
    
    if (favourites.length === 0) {
      console.log(`📭 No users have beach ${beachId} (${beachName}) in favourites`);
      return { created: 0, skipped: 0 };
    }
    
    console.log(`👥 Found ${favourites.length} users with ${beachName} in favourites`);
    
    let created = 0;
    let skipped = 0;
    
    // עבור כל משתמש במועדפים
    for (const fav of favourites) {
      const user = fav.userId;
      
      if (!user) {
        skipped++;
        continue;
      }
      
      // בדיקה אם התחזית תואמת להעדפות המשתמש
      console.log(`🔍 Checking match for user ${user._id || user.email}:`, {
        forecast: {
          waveHeight: forecastData.waveHeight,
          windSpeed: forecastData.windSpeed,
          temperature: forecastData.temperature
        },
        preferences: {
          waveHeight: user.preferences?.waveHeight,
          windSpeed: user.preferences?.windSpeed,
          temperature: user.preferences?.temperature
        }
      });
      
      const matchResult = matchesUserPreferences(forecastData, user.preferences);
      
      console.log(`📊 Match result for user ${user._id || user.email}: ${matchResult.isMatch ? '✅ MATCH!' : '❌ NO MATCH'} - ${matchResult.message}`);
      
      if (!matchResult.isMatch) {
        skipped++;
        continue;
      }
      
      // בדיקת דה-דופ - האם כבר נשלחה התראה לחוף זה בחלון הזמן
      const existingNotification = await Notification.findOne({
        userId: user._id,
        beachId,
        'meta.bucket': bucket
      });
      
      if (existingNotification) {
        console.log(`🔄 Duplicate notification prevented for user ${user._id}, beach ${beachId}, bucket ${bucket}`);
        skipped++;
        continue;
      }
      
      // יצירת התראה חדשה
      const message = createIdealMessage(beachName, forecastData, matchResult);
      
      const notification = new Notification({
        userId: user._id,
        beachId,
        message,
        type: 'ideal',
        meta: {
          bucket,
          forecastData: {
            waveHeight: forecastData.waveHeight,
            windSpeed: forecastData.windSpeed,
            temperature: forecastData.temperature
          },
          matchScore: matchResult.score
        }
      });
      
      await notification.save();
      created++;
      
      console.log(`✅ Created ideal notification for user ${user._id} (${user.fullName || user.email})`);
    }
    
    console.log(`🎯 Producer Hook completed: ${created} created, ${skipped} skipped`);
    return { created, skipped, bucket };
    
  } catch (error) {
    console.error('❌ Producer Hook error:', error);
    throw error;
  }
}

module.exports = {
  produceForecastNotifications,
  createBucket,
  matchesUserPreferences,
  NOTIF_BUCKET_HOURS
};

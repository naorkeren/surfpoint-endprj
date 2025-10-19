const User = require('../models/User');
const Notification = require('../models/Notification');
const gpsProximityService = require('./gpsProximityService');

/**
 * שירות התראות קרבה לחופים
 * יוצר התראות כשמשתמש נמצא בקרבת חוף ויש לו תנאים אידיאליים
 */
class ProximityNotificationService {

  /**
   * בדיקת קרבה של משתמש לחופים ויצירת התראות בהתאם
   * @param {string} userId מזהה המשתמש
   * @param {number} userLat קו רוחב המשתמש
   * @param {number} userLng קו אורך המשתמש
   * @returns {Promise<Object>} תוצאת העיבוד
   */
  async checkAndNotifyProximity(userId, userLat, userLng) {
    try {
      // שליפת המשתמש עם הגדרות קרבה
      const user = await User.findById(userId).lean();
      if (!user) {
        throw new Error('User not found');
      }

      if (!user.location || !user.location.allowProximityNotifications) {
        return {
          processed: false,
          reason: 'User has not enabled proximity notifications'
        };
      }

      const radius = user.location.proximityRadius || 5;

      // חיפוש חופים קרובים
      const nearbyBeaches = await gpsProximityService.findNearbyBeaches(
        userLat, 
        userLng, 
        radius
      );

      if (nearbyBeaches.length === 0) {
        return {
          processed: true,
          nearbyBeaches: 0,
          notifications: 0
        };
      }

      // יצירת התראות לחופים קרובים
      let notificationsCreated = 0;
      const processedBeaches = [];

      for (const beach of nearbyBeaches) {
        try {
          const notificationCreated = await this.createProximityNotification(
            userId, 
            beach, 
            Math.round(beach.distance * 100) / 100
          );

          if (notificationCreated) {
            notificationsCreated++;
          }

          processedBeaches.push({
            beachId: beach._id,
            name: beach.name,
            distance: Math.round(beach.distance * 100) / 100,
            notificationCreated
          });

        } catch (error) {
          console.error(`⚠️ Error processing proximity for beach ${beach._id}:`, error.message);
          processedBeaches.push({
            beachId: beach._id,
            name: beach.name,
            distance: Math.round(beach.distance * 100) / 100,
            notificationCreated: false,
            error: error.message
          });
        }
      }

      return {
        processed: true,
        userLocation: { lat: userLat, lng: userLng },
        radius,
        nearbyBeaches: nearbyBeaches.length,
        notifications: notificationsCreated,
        beaches: processedBeaches
      };

    } catch (error) {
      console.error('Proximity notification check error:', error);
      throw error;
    }
  }

  /**
   * יצירת התראת קרבה לחוף ספציפי
   * @param {string} userId מזהה המשתמש
   * @param {Object} beach פרטי החוף
   * @param {number} distance מרחק בקילומטרים
   * @returns {Promise<boolean>} האם נוצרה התראה חדשה
   */
  async createProximityNotification(userId, beach, distance) {
    try {
      // בדיקה אם כבר נשלחה התראה קרבה לחוף זה היום
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const existingNotification = await Notification.findOne({
        userId,
        beachId: beach._id,
        type: 'proximity',
        dateSent: { $gte: today }
      });

      if (existingNotification) {
        console.log(`🔄 Proximity notification already sent today for user ${userId}, beach ${beach._id}`);
        return false;
      }

      // יצירת הודעת קרבה
      const message = this.createProximityMessage(beach.name, distance);

      const notification = new Notification({
        userId,
        beachId: beach._id,
        message,
        type: 'proximity',
        meta: {
          distance,
          coordinates: beach.coordinates
        }
      });

      await notification.save();

      console.log(`📍 Created proximity notification for user ${userId}: ${beach.name} (${distance}km)`);
      return true;

    } catch (error) {
      console.error(`Error creating proximity notification:`, error);
      return false;
    }
  }

  /**
   * יצירת הודעת קרבה
   * @param {string} beachName שם החוף
   * @param {number} distance מרחק בקילומטרים
   * @returns {string}
   */
  createProximityMessage(beachName, distance) {
    if (distance < 1) {
      return `🏖️ אתה נמצא ממש ליד ${beachName}! (${distance} ק"מ)`;
    } else if (distance < 2) {
      return `🌊 אתה קרוב ל${beachName} - רק ${distance} ק"מ`;
    } else {
      return `📍 ${beachName} נמצא ${distance} ק"מ ממך`;
    }
  }

  /**
   * בדיקה ועדכון קרבה עבור כל המשתמשים שאפשרו התראות קרבה
   * (לשימוש עתידי בטיימר או webhook)
   * @returns {Promise<Object>} סיכום העיבוד
   */
  async processAllUsersProximity() {
    try {
      console.log('🔍 Starting proximity check for all users...');

      // שליפת משתמשים שאפשרו התראות קרבה ויש להם מיקום עדכני
      const usersWithLocation = await User.find({
        'location.allowProximityNotifications': true,
        'location.lastLocation.latitude': { $exists: true },
        'location.lastLocation.longitude': { $exists: true },
        'location.lastLocationUpdatedAt': {
          $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // עדכון במהלך 24 שעות אחרונות
        }
      }).lean();

      if (usersWithLocation.length === 0) {
        console.log('📭 No users with recent location and proximity notifications enabled');
        return { processed: 0, notifications: 0 };
      }

      console.log(`📍 Found ${usersWithLocation.length} users with location and proximity enabled`);

      let totalNotifications = 0;
      const results = [];

      for (const user of usersWithLocation) {
        try {
          const { latitude, longitude } = user.location.lastLocation;
          
          const result = await this.checkAndNotifyProximity(
            user._id,
            latitude,
            longitude
          );

          totalNotifications += result.notifications || 0;
          results.push({
            userId: user._id,
            email: user.email,
            ...result
          });

        } catch (error) {
          console.error(`⚠️ Error processing proximity for user ${user._id}:`, error.message);
          results.push({
            userId: user._id,
            email: user.email,
            processed: false,
            error: error.message
          });
        }
      }

      console.log(`✅ Proximity processing completed: ${totalNotifications} notifications created`);

      return {
        processed: usersWithLocation.length,
        notifications: totalNotifications,
        results
      };

    } catch (error) {
      console.error('❌ Error in processAllUsersProximity:', error);
      throw error;
    }
  }

  /**
   * ניקוי התראות קרבה ישנות (מעל 7 ימים)
   * @returns {Promise<number>} מספר התראות שנמחקו
   */
  async cleanupOldProximityNotifications() {
    try {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      const result = await Notification.deleteMany({
        type: 'proximity',
        dateSent: { $lt: sevenDaysAgo }
      });

      console.log(`🧹 Cleaned up ${result.deletedCount} old proximity notifications`);
      return result.deletedCount;

    } catch (error) {
      console.error('Error cleaning up old proximity notifications:', error);
      throw error;
    }
  }

  /**
   * בדיקת בריאות השירות
   * @returns {Promise<Object>}
   */
  async healthCheck() {
    try {
      // ספירת משתמשים עם הגדרות קרבה
      const usersWithProximity = await User.countDocuments({
        'location.allowProximityNotifications': true
      });

      // ספירת משתמשים עם מיקום עדכני
      const usersWithRecentLocation = await User.countDocuments({
        'location.allowProximityNotifications': true,
        'location.lastLocationUpdatedAt': {
          $gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
        }
      });

      // ספירת התראות קרבה היום
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const proximityNotificationsToday = await Notification.countDocuments({
        type: 'proximity',
        dateSent: { $gte: today }
      });

      return {
        status: 'healthy',
        usersWithProximityEnabled: usersWithProximity,
        usersWithRecentLocation: usersWithRecentLocation,
        proximityNotificationsToday,
        gpsService: await gpsProximityService.healthCheck()
      };

    } catch (error) {
      return {
        status: 'error',
        error: error.message
      };
    }
  }
}

module.exports = new ProximityNotificationService();

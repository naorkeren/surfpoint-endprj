const Beach = require('../models/Beach');

/**
 * שירות GPS Proximity לחישוב מרחקים וחיפוש חופים קרובים
 */
class GpsProximityService {

  /**
   * חישוב מרחק בין שתי נקודות (Haversine Formula)
   * @param {number} lat1 קו רוחב נקודה 1
   * @param {number} lng1 קו אורך נקודה 1
   * @param {number} lat2 קו רוחב נקודה 2
   * @param {number} lng2 קו אורך נקודה 2
   * @returns {number} מרחק בקילומטרים
   */
  calculateDistance(lat1, lng1, lat2, lng2) {
    if (!this.isValidCoordinate(lat1, lng1) || !this.isValidCoordinate(lat2, lng2)) {
      return null;
    }

    const R = 6371; // רדיוס כדור הארץ בקילומטרים
    const dLat = this.toRadians(lat2 - lat1);
    const dLng = this.toRadians(lng2 - lng1);
    
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    
    return R * c; // מרחק בקילומטרים
  }

  /**
   * המרה לרדיאנים
   * @param {number} degrees מעלות
   * @returns {number} רדיאנים
   */
  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  /**
   * בדיקת תקינות קואורדינטות
   * @param {number} lat קו רוחב
   * @param {number} lng קו אורך
   * @returns {boolean}
   */
  isValidCoordinate(lat, lng) {
    return (
      typeof lat === 'number' && 
      typeof lng === 'number' &&
      lat >= -90 && lat <= 90 &&
      lng >= -180 && lng <= 180 &&
      !isNaN(lat) && !isNaN(lng)
    );
  }

  /**
   * חילוץ קואורדינטות מחוף
   * @param {Object} beach מסמך החוף
   * @returns {Object|null} {lat, lng} או null
   */
  extractCoordinates(beach) {
    // נסה GeoJSON format קודם
    if (beach.location && beach.location.coordinates && Array.isArray(beach.location.coordinates)) {
      const [lng, lat] = beach.location.coordinates;
      if (this.isValidCoordinate(lat, lng)) {
        return { lat, lng };
      }
    }

    // נסה שדות lat/lng נפרדים
    if (beach.lat !== undefined && beach.lng !== undefined) {
      const lat = parseFloat(beach.lat);
      const lng = parseFloat(beach.lng);
      if (this.isValidCoordinate(lat, lng)) {
        return { lat, lng };
      }
    }

    return null;
  }

  /**
   * חיפוש חופים קרובים לנקודה מסוימת
   * @param {number} userLat קו רוחב המשתמש
   * @param {number} userLng קו אורך המשתמש
   * @param {number} radiusKm רדיוס בקילומטרים
   * @param {Object} options אפשרויות נוספות
   * @returns {Promise<Array>} רשימת חופים קרובים
   */
  async findNearbyBeaches(userLat, userLng, radiusKm = 5, options = {}) {
    if (!this.isValidCoordinate(userLat, userLng)) {
      throw new Error('Invalid user coordinates');
    }

    // ולידציה של רדיוס
    const radius = this.validateRadius(radiusKm);

    // שליפת כל החופים עם קואורדינטות
    const beaches = await Beach.find({
      $or: [
        { 'location.coordinates': { $exists: true, $ne: null } },
        { lat: { $exists: true }, lng: { $exists: true } }
      ]
    }).lean();

    if (beaches.length === 0) {
      return [];
    }

    // חישוב מרחקים וסינון
    const nearbyBeaches = [];

    for (const beach of beaches) {
      const coords = this.extractCoordinates(beach);
      if (!coords) continue;

      const distance = this.calculateDistance(userLat, userLng, coords.lat, coords.lng);
      if (distance === null) continue;

      if (distance <= radius) {
        nearbyBeaches.push({
          ...beach,
          distance,
          coordinates: coords
        });
      }
    }

    // מיון לפי מרחק (הקרוב ביותר ראשון)
    nearbyBeaches.sort((a, b) => a.distance - b.distance);

    // החלת limit אם צוין
    if (options.limit && options.limit > 0) {
      return nearbyBeaches.slice(0, options.limit);
    }

    return nearbyBeaches;
  }

  /**
   * חיפוש החוף הקרוב ביותר
   * @param {number} userLat קו רוחב המשתמש
   * @param {number} userLng קו אורך המשתמש
   * @param {number} maxRadiusKm רדיוס מקסימלי לחיפוש
   * @returns {Promise<Object|null>} החוף הקרוב ביותר או null
   */
  async findClosestBeach(userLat, userLng, maxRadiusKm = 50) {
    const nearbyBeaches = await this.findNearbyBeaches(userLat, userLng, maxRadiusKm, { limit: 1 });
    return nearbyBeaches.length > 0 ? nearbyBeaches[0] : null;
  }

  /**
   * קבלת סטטיסטיקות חופים לפי מרחק
   * @param {number} userLat קו רוחב המשתמש
   * @param {number} userLng קו אורך המשתמש
   * @param {Array} radiusRanges מערך רדיוסים לבדיקה
   * @returns {Promise<Object>} סטטיסטיקות
   */
  async getProximityStats(userLat, userLng, radiusRanges = [2, 5, 10, 25]) {
    if (!this.isValidCoordinate(userLat, userLng)) {
      throw new Error('Invalid user coordinates');
    }

    const stats = {
      location: { lat: userLat, lng: userLng },
      ranges: {}
    };

    for (const radius of radiusRanges) {
      const beaches = await this.findNearbyBeaches(userLat, userLng, radius);
      stats.ranges[`${radius}km`] = {
        count: beaches.length,
        closest: beaches.length > 0 ? {
          name: beaches[0].name,
          distance: Math.round(beaches[0].distance * 100) / 100 // 2 digits after decimal
        } : null
      };
    }

    return stats;
  }

  /**
   * בדיקה האם נקודה נמצאת בקרבת חוף ספציפי
   * @param {number} userLat קו רוחב המשתמש
   * @param {number} userLng קו אורך המשתמש
   * @param {string} beachId מזהה החוף
   * @param {number} radiusKm רדיוס בקילומטרים
   * @returns {Promise<Object|null>} פרטי הקרבה או null
   */
  async checkBeachProximity(userLat, userLng, beachId, radiusKm = 5) {
    if (!this.isValidCoordinate(userLat, userLng)) {
      throw new Error('Invalid user coordinates');
    }

    const beach = await Beach.findById(beachId).lean();
    if (!beach) {
      throw new Error('Beach not found');
    }

    const beachCoords = this.extractCoordinates(beach);
    if (!beachCoords) {
      throw new Error('Beach has no valid coordinates');
    }

    const distance = this.calculateDistance(userLat, userLng, beachCoords.lat, beachCoords.lng);
    const isNearby = distance !== null && distance <= radiusKm;

    return {
      beach: {
        _id: beach._id,
        name: beach.name,
        location: beach.location,
        coordinates: beachCoords
      },
      user: {
        coordinates: { lat: userLat, lng: userLng }
      },
      distance,
      radius: radiusKm,
      isNearby,
      message: isNearby ? 
        `אתה נמצא ${Math.round(distance * 100) / 100} ק"מ מ${beach.name}` :
        `אתה רחוק ${Math.round(distance * 100) / 100} ק"מ מ${beach.name} (מעבר לרדיוס ${radiusKm} ק"מ)`
    };
  }

  /**
   * ולידציה של רדיוס
   * @param {number} radius רדיוס מבוקש
   * @returns {number} רדיוס מתוקן
   */
  validateRadius(radius) {
    const num = parseFloat(radius);
    if (isNaN(num) || num <= 0) {
      return 5; // ברירת מחדל
    }
    // clamp בין 0.5 ל-50 ק"מ
    return Math.max(0.5, Math.min(50, num));
  }

  /**
   * בדיקת בריאות השירות
   * @returns {Promise<Object>}
   */
  async healthCheck() {
    try {
      // ספירת חופים עם קואורדינטות
      const beachesWithCoords = await Beach.countDocuments({
        $or: [
          { 'location.coordinates': { $exists: true, $ne: null } },
          { lat: { $exists: true }, lng: { $exists: true } }
        ]
      });

      // בדיקת חישוב מרחק בסיסי
      const testDistance = this.calculateDistance(32.0853, 34.7818, 31.2461, 34.7940);
      const isCalculationWorking = testDistance !== null && testDistance > 0;

      return {
        status: 'healthy',
        beachesWithCoordinates: beachesWithCoords,
        distanceCalculation: isCalculationWorking ? 'working' : 'error',
        testDistance: isCalculationWorking ? `${Math.round(testDistance * 100) / 100} km` : null
      };
    } catch (error) {
      return {
        status: 'error',
        error: error.message
      };
    }
  }
}

module.exports = new GpsProximityService();

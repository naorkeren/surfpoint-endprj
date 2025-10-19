const axios = require('axios');

/**
 * Open-Meteo Marine API Adapter
 * מטפל בנתוני גלים: גובה, כיוון, תקופה
 */
class MarineAdapter {
  constructor() {
    this.baseUrl = process.env.OPEN_METEO_MARINE_URL || 'https://marine-api.open-meteo.com/v1/marine';
    this.timeout = parseInt(process.env.OPEN_METEO_TIMEOUT_MS) || 12000;
    this.timezone = process.env.OPEN_METEO_TIMEZONE || 'auto';
  }

  /**
   * קריאה לOpen-Meteo Marine API עבור נתוני גלים
   * @param {number} latitude - קו רוחב
   * @param {number} longitude - קו אורך
   * @param {Object} options - אפשרויות נוספות
   * @returns {Promise<Array>} מערך נתונים לפי שעות
   */
  async fetchMarineData(latitude, longitude, options = {}) {
    try {
      const params = {
        latitude: latitude,
        longitude: longitude,
        hourly: 'wave_height,wave_direction,wave_period',
        timezone: this.timezone
      };

      // הוספת חלון זמן אם סופק
      if (options.from) params.start_date = options.from;
      if (options.to) params.end_date = options.to;

      const response = await axios.get(this.baseUrl, {
        params,
        timeout: this.timeout,
        headers: {
          'User-Agent': 'SurfPoint-Companion/1.0'
        }
      });

      if (!response.data || !response.data.hourly) {
        throw new Error('Invalid response format from Marine API');
      }

      return this.parseMarineResponse(response.data);

    } catch (error) {
      console.error('Marine API Error:', {
        message: error.message,
        code: error.response?.status,
        lat: latitude,
        lng: longitude
      });
      throw new Error(`Marine API failed: ${error.message}`);
    }
  }

  /**
   * עיבוד תגובת ה-API למבנה סטנדרטי
   * @param {Object} data - תגובת Open-Meteo
   * @returns {Array} נתונים מעובדים
   */
  parseMarineResponse(data) {
    const { hourly } = data;
    const timeArray = hourly.time || [];
    const waveHeightArray = hourly.wave_height || [];
    const waveDirectionArray = hourly.wave_direction || [];
    const wavePeriodArray = hourly.wave_period || [];

    return timeArray.map((time, index) => ({
      time: new Date(time),
      waveHeight: waveHeightArray[index] || null,
      waveDirection: waveDirectionArray[index] || null,
      wavePeriod: wavePeriodArray[index] || null
    }));
  }

  /**
   * בדיקת תקינות הקואורדינטות
   * @param {number} latitude 
   * @param {number} longitude 
   */
  validateCoordinates(latitude, longitude) {
    if (typeof latitude !== 'number' || latitude < -90 || latitude > 90) {
      throw new Error('Invalid latitude: must be between -90 and 90');
    }
    if (typeof longitude !== 'number' || longitude < -180 || longitude > 180) {
      throw new Error('Invalid longitude: must be between -180 and 180');
    }
  }

  /**
   * קריאה עם retry logic
   * @param {number} latitude 
   * @param {number} longitude 
   * @param {Object} options 
   * @param {number} maxRetries 
   * @returns {Promise<Array>}
   */
  async fetchWithRetry(latitude, longitude, options = {}, maxRetries = 3) {
    this.validateCoordinates(latitude, longitude);

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.fetchMarineData(latitude, longitude, options);
      } catch (error) {
        if (attempt === maxRetries) {
          throw error;
        }
        
        // Exponential backoff
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000);
        console.warn(`Marine API attempt ${attempt} failed, retrying in ${delay}ms:`, error.message);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
}

module.exports = MarineAdapter;

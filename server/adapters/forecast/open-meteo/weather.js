const axios = require('axios');

/**
 * Open-Meteo Weather API Adapter
 * מטפל בנתוני רוח וטמפרטורה
 */
class WeatherAdapter {
  constructor() {
    this.baseUrl = process.env.OPEN_METEO_WEATHER_URL || 'https://api.open-meteo.com/v1/forecast';
    this.timeout = parseInt(process.env.OPEN_METEO_TIMEOUT_MS) || 12000;
    this.timezone = process.env.OPEN_METEO_TIMEZONE || 'auto';
  }

  /**
   * קריאה לOpen-Meteo Weather API עבור נתוני רוח וטמפרטורה
   * @param {number} latitude - קו רוחב
   * @param {number} longitude - קו אורך
   * @param {Object} options - אפשרויות נוספות
   * @returns {Promise<Array>} מערך נתונים לפי שעות
   */
  async fetchWeatherData(latitude, longitude, options = {}) {
    try {
      const params = {
        latitude: latitude,
        longitude: longitude,
        hourly: 'wind_speed_10m,wind_direction_10m,temperature_2m',
        windspeed_unit: 'kmh',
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
        throw new Error('Invalid response format from Weather API');
      }

      return this.parseWeatherResponse(response.data);

    } catch (error) {
      console.error('Weather API Error:', {
        message: error.message,
        code: error.response?.status,
        lat: latitude,
        lng: longitude
      });
      throw new Error(`Weather API failed: ${error.message}`);
    }
  }

  /**
   * עיבוד תגובת ה-API למבנה סטנדרטי
   * @param {Object} data - תגובת Open-Meteo
   * @returns {Array} נתונים מעובדים
   */
  parseWeatherResponse(data) {
    const { hourly } = data;
    const timeArray = hourly.time || [];
    const windSpeedArray = hourly.wind_speed_10m || [];
    const windDirectionArray = hourly.wind_direction_10m || [];
    const temperatureArray = hourly.temperature_2m || [];

    return timeArray.map((time, index) => ({
      time: new Date(time),
      windSpeed: windSpeedArray[index] || null,
      windDirection: windDirectionArray[index] || null,
      temperature: temperatureArray[index] || null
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
        return await this.fetchWeatherData(latitude, longitude, options);
      } catch (error) {
        if (attempt === maxRetries) {
          throw error;
        }
        
        // Exponential backoff
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000);
        console.warn(`Weather API attempt ${attempt} failed, retrying in ${delay}ms:`, error.message);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  /**
   * בדיקת גבולות נתונים (לטמפרטורה ורוח קיצוניים)
   * @param {Object} weatherData 
   * @returns {Object} נתונים מתוקננים
   */
  validateWeatherData(weatherData) {
    return weatherData.map(item => ({
      ...item,
      windSpeed: this.clampValue(item.windSpeed, 0, 300), // עד 300 קמ"ש
      temperature: this.clampValue(item.temperature, -50, 60), // טווח סביר
      windDirection: this.clampValue(item.windDirection, 0, 359) // מעלות
    }));
  }

  /**
   * הגבלת ערך לטווח מסוים
   * @param {number} value 
   * @param {number} min 
   * @param {number} max 
   * @returns {number}
   */
  clampValue(value, min, max) {
    if (value === null || value === undefined) return null;
    return Math.min(Math.max(value, min), max);
  }
}

module.exports = WeatherAdapter;

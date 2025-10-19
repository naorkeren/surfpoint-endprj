const MarineAdapter = require('./marine');
const WeatherAdapter = require('./weather');

/**
 * Open-Meteo Unified Adapter
 * מאחד נתוני גלים ומזג אויר למבנה SurfForecast אחיד
 */
class OpenMeteoAdapter {
  constructor() {
    this.marineAdapter = new MarineAdapter();
    this.weatherAdapter = new WeatherAdapter();
    this.rateLimit = parseInt(process.env.OPEN_METEO_RATE_QPM) || 60; // 60 קריאות לדקה
    this.requestTimes = [];
  }

  /**
   * פונקציה מאוחדת לקבלת נתוני תחזית מלאים
   * @param {number} lat - קו רוחב
   * @param {number} lng - קו אורך
   * @param {Object} options - אפשרויות (from, to)
   * @returns {Promise<Array>} מערך DTOs של SurfForecast
   */
  async fetchUnified(lat, lng, options = {}) {
    try {
      // בדיקת rate limit
      await this.checkRateLimit();

      // קריאות במקביל לשני ה-APIs
      const [marineData, weatherData] = await Promise.all([
        this.marineAdapter.fetchWithRetry(lat, lng, options),
        this.weatherAdapter.fetchWithRetry(lat, lng, options)
      ]);

      // איחוד הנתונים לפי timestamp
      const unifiedData = this.mergeDataByTime(marineData, weatherData);

      // המרה ל-DTO פנימי
      return this.convertToSurfForecastDTO(unifiedData);

    } catch (error) {
      console.error('OpenMeteo Unified Error:', {
        message: error.message,
        lat,
        lng,
        options
      });
      throw new Error(`Failed to fetch unified forecast: ${error.message}`);
    }
  }

  /**
   * בדיקת גבולות rate limit
   */
  async checkRateLimit() {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;

    // ניקוי בקשות ישנות מעל דקה
    this.requestTimes = this.requestTimes.filter(time => time > oneMinuteAgo);

    // בדיקה אם חרגנו מהגבול
    if (this.requestTimes.length >= this.rateLimit) {
      const oldestRequest = Math.min(...this.requestTimes);
      const waitTime = 60000 - (now - oldestRequest);
      
      if (waitTime > 0) {
        console.warn(`Rate limit reached, waiting ${waitTime}ms`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }

    // רישום הבקשה הנוכחית
    this.requestTimes.push(now);
  }

  /**
   * איחוד נתוני גלים ומזג אויר לפי זמן
   * @param {Array} marineData - נתוני גלים
   * @param {Array} weatherData - נתוני מזג אויר
   * @returns {Array} נתונים מאוחדים
   */
  mergeDataByTime(marineData, weatherData) {
    const mergedMap = new Map();

    // הוספת נתוני גלים
    marineData.forEach(marine => {
      const timeKey = marine.time.toISOString();
      mergedMap.set(timeKey, {
        time: marine.time,
        waveHeight: marine.waveHeight,
        waveDirection: marine.waveDirection,
        wavePeriod: marine.wavePeriod
      });
    });

    // איחוד עם נתוני מזג אויר
    weatherData.forEach(weather => {
      const timeKey = weather.time.toISOString();
      const existing = mergedMap.get(timeKey) || { time: weather.time };
      
      mergedMap.set(timeKey, {
        ...existing,
        windSpeed: weather.windSpeed,
        windDirection: weather.windDirection,
        temperature: weather.temperature
      });
    });

    // החזרה כמערך מסודר
    return Array.from(mergedMap.values())
      .sort((a, b) => a.time - b.time);
  }

  /**
   * המרה למבנה DTO פנימי של SurfForecast
   * @param {Array} unifiedData - נתונים מאוחדים
   * @returns {Array} מערך DTOs
   */
  convertToSurfForecastDTO(unifiedData) {
    return unifiedData.map(item => ({
      forecastDate: item.time, // UTC ISODate
      waveHeight: this.validateNumber(item.waveHeight, 0, 20), // מטר
      windSpeed: this.validateNumber(item.windSpeed, 0, 200), // קמ"ש
      temperature: this.validateNumber(item.temperature, -10, 50), // צלזיוס
      windDirection: this.validateNumber(item.windDirection, 0, 359), // מעלות (אופציונלי)
      wavePeriod: this.validateNumber(item.wavePeriod, 0, 30), // שניות (אופציונלי)
      waveDirection: this.validateNumber(item.waveDirection, 0, 359), // מעלות (אופציונלי)
      source: 'open-meteo'
    }));
  }

  /**
   * ולידציה והגבלה של ערכים מספריים
   * @param {number} value - הערך לבדיקה
   * @param {number} min - ערך מינימום
   * @param {number} max - ערך מקסימום
   * @returns {number|null} ערך מתוקנן או null
   */
  validateNumber(value, min, max) {
    if (value === null || value === undefined || isNaN(value)) {
      return null;
    }
    
    const num = Number(value);
    if (num < min || num > max) {
      console.warn(`Value ${num} out of range [${min}, ${max}], setting to null`);
      return null;
    }
    
    return num;
  }

  /**
   * קבלת נתונים עם AbortController לביטול בזמן timeout
   * @param {number} lat 
   * @param {number} lng 
   * @param {Object} options 
   * @param {number} timeoutMs 
   * @returns {Promise<Array>}
   */
  async fetchUnifiedWithTimeout(lat, lng, options = {}, timeoutMs = 15000) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const result = await this.fetchUnified(lat, lng, {
        ...options,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return result;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error(`Request timeout after ${timeoutMs}ms`);
      }
      throw error;
    }
  }

  /**
   * סטטיסטיקות של ה-adapter
   * @returns {Object} מידע על מצב ה-adapter
   */
  getStats() {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    const recentRequests = this.requestTimes.filter(time => time > oneMinuteAgo);

    return {
      rateLimit: this.rateLimit,
      requestsLastMinute: recentRequests.length,
      remainingRequests: Math.max(0, this.rateLimit - recentRequests.length),
      adapters: {
        marine: this.marineAdapter.constructor.name,
        weather: this.weatherAdapter.constructor.name
      }
    };
  }
}

module.exports = OpenMeteoAdapter;

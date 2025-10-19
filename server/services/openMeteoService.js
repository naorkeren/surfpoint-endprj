const axios = require('axios');

/**
 * שירות Open-Meteo לקריאת נתוני תחזיות גלים ומזג אוויר
 * תומך ב-Marine API (גלים) ו-Weather API (רוח וטמפרטורה)
 */
class OpenMeteoService {
  constructor() {
    this.marineApiUrl = process.env.OPEN_METEO_MARINE_URL || 'https://marine-api.open-meteo.com/v1/marine';
    this.weatherApiUrl = process.env.OPEN_METEO_WEATHER_URL || 'https://api.open-meteo.com/v1/forecast';
    this.timeout = parseInt(process.env.OPEN_METEO_TIMEOUT_MS) || 12000;
    this.timezone = process.env.OPEN_METEO_TIMEZONE || 'auto';
    this.rateLimit = parseInt(process.env.OPEN_METEO_RATE_QPM) || 60;
    
    // Rate limiting tracking
    this.requestTimes = [];
  }

  /**
   * בדיקת rate limiting
   */
  checkRateLimit() {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    // ניקוי בקשות ישנות
    this.requestTimes = this.requestTimes.filter(time => time > oneMinuteAgo);
    
    if (this.requestTimes.length >= this.rateLimit) {
      throw new Error(`Rate limit exceeded: ${this.rateLimit} requests per minute`);
    }
    
    this.requestTimes.push(now);
  }

  /**
   * קבלת נתוני גלים מ-Marine API
   * @param {number} latitude 
   * @param {number} longitude 
   * @returns {Promise<Object>} נתוני גלים
   */
  async getMarineData(latitude, longitude) {
    try {
      this.checkRateLimit();
      
      const response = await axios.get(this.marineApiUrl, {
        params: {
          latitude,
          longitude,
          hourly: 'wave_height,wave_direction,wave_period',
          timezone: this.timezone
        },
        timeout: this.timeout
      });

      return response.data;
    } catch (error) {
      console.error('❌ Marine API Error:', error.message);
      throw new Error(`Failed to fetch marine data: ${error.message}`);
    }
  }

  /**
   * קבלת נתוני מזג אוויר מ-Weather API
   * @param {number} latitude 
   * @param {number} longitude 
   * @returns {Promise<Object>} נתוני מזג אוויר
   */
  async getWeatherData(latitude, longitude) {
    try {
      this.checkRateLimit();
      
      const response = await axios.get(this.weatherApiUrl, {
        params: {
          latitude,
          longitude,
          hourly: 'wind_speed_10m,wind_direction_10m,temperature_2m',
          windspeed_unit: 'kmh',
          timezone: this.timezone
        },
        timeout: this.timeout
      });

      return response.data;
    } catch (error) {
      console.error('❌ Weather API Error:', error.message);
      throw new Error(`Failed to fetch weather data: ${error.message}`);
    }
  }

  /**
   * קבלת נתונים משולבים (גלים + מזג אוויר) לחוף ספציפי
   * @param {number} latitude 
   * @param {number} longitude 
   * @returns {Promise<Object>} נתונים משולבים
   */
  async getCombinedForecastData(latitude, longitude) {
    try {
      console.log(`🌊 Fetching forecast data for coordinates: ${latitude}, ${longitude}`);

      // קריאות מקבילות לשני ה-APIs
      const [marineData, weatherData] = await Promise.all([
        this.getMarineData(latitude, longitude),
        this.getWeatherData(latitude, longitude)
      ]);

      // מיזוג הנתונים לפי זמן
      const combinedData = this.mergeForecastData(marineData, weatherData);

      console.log(`✅ Successfully fetched and merged forecast data for ${latitude}, ${longitude}`);
      return combinedData;

    } catch (error) {
      console.error(`❌ Combined forecast error for ${latitude}, ${longitude}:`, error.message);
      throw error;
    }
  }

  /**
   * מיזוג נתוני Marine ו-Weather לפי timestamp
   * @param {Object} marineData נתוני גלים
   * @param {Object} weatherData נתוני מזג אוויר
   * @returns {Array} מערך של נתונים משולבים לכל שעה
   */
  mergeForecastData(marineData, weatherData) {
    const mergedForecasts = [];

    // בדיקה שיש נתונים בשני המקורות
    if (!marineData.hourly || !weatherData.hourly) {
      throw new Error('Missing hourly data in API response');
    }

    const marineTimes = marineData.hourly.time || [];
    const marineWaveHeight = marineData.hourly.wave_height || [];
    const marineWaveDirection = marineData.hourly.wave_direction || [];
    const marineWavePeriod = marineData.hourly.wave_period || [];

    const weatherTimes = weatherData.hourly.time || [];
    const weatherWindSpeed = weatherData.hourly.wind_speed_10m || [];
    const weatherWindDirection = weatherData.hourly.wind_direction_10m || [];
    const weatherTemperature = weatherData.hourly.temperature_2m || [];

    // מיזוג לפי זמן - נעבור על כל שעה ונחפש התאמה
    for (let i = 0; i < marineTimes.length; i++) {
      const marineTime = marineTimes[i];
      
      // חיפוש זמן תואם בנתוני מזג האוויר
      const weatherIndex = weatherTimes.findIndex(time => time === marineTime);
      
      if (weatherIndex !== -1) {
        // מצאנו התאמה - נוצר רשומה משולבת
        mergedForecasts.push({
          timestamp: marineTime,
          waveHeight: marineWaveHeight[i] || null,
          waveDirection: marineWaveDirection[i] || null,
          wavePeriod: marineWavePeriod[i] || null,
          windSpeed: weatherWindSpeed[weatherIndex] || null,
          windDirection: weatherWindDirection[weatherIndex] || null,
          temperature: weatherTemperature[weatherIndex] || null
        });
      }
    }

    console.log(`🔗 Merged ${mergedForecasts.length} hourly forecasts`);
    return mergedForecasts;
  }

  /**
   * המרת נתוני Open-Meteo למבנה SurfForecast שלנו
   * @param {Object} forecastData נתון אחד ממערך הנתונים המשולבים
   * @param {string} beachId מזהה החוף
   * @returns {Object} נתון במבנה SurfForecast
   */
  convertToSurfForecast(forecastData, beachId) {
    const forecastDate = new Date(forecastData.timestamp);
    
    return {
      beachId,
      forecastDate,
      hourBlockStart: forecastDate.getHours(),
      waveHeight: forecastData.waveHeight,
      waveDirection: forecastData.waveDirection,
      wavePeriod: forecastData.wavePeriod,
      windSpeed: forecastData.windSpeed,
      windDirection: forecastData.windDirection,
      temperature: forecastData.temperature,
      source: 'open-meteo',
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  /**
   * בדיקת חיבור ל-APIs
   * @returns {Promise<Object>} סטטוס החיבור
   */
  async healthCheck() {
    const results = {
      marine: { status: 'unknown', latency: 0 },
      weather: { status: 'unknown', latency: 0 }
    };

    // בדיקת Marine API עם קואורדינטות דמה (תל אביב)
    try {
      const start = Date.now();
      await this.getMarineData(32.0853, 34.7818);
      results.marine = {
        status: 'healthy',
        latency: Date.now() - start
      };
    } catch (error) {
      results.marine = {
        status: 'error',
        error: error.message,
        latency: 0
      };
    }

    // בדיקת Weather API
    try {
      const start = Date.now();
      await this.getWeatherData(32.0853, 34.7818);
      results.weather = {
        status: 'healthy',
        latency: Date.now() - start
      };
    } catch (error) {
      results.weather = {
        status: 'error',
        error: error.message,
        latency: 0
      };
    }

    return results;
  }
}

module.exports = new OpenMeteoService();

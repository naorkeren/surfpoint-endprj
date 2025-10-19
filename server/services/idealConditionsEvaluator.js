/**
 * שירות להערכת תנאים אידיאליים בהתבסס על העדפות המשתמש
 * משמש בשילוב עם notification producer ליצירת התראות מותאמות אישית
 */
class IdealConditionsEvaluator {
  
  /**
   * בדיקה האם תחזית תואמת להעדפות המשתמש
   * @param {Object} forecastData נתוני התחזית
   * @param {Object} userPreferences העדפות המשתמש
   * @returns {Object} תוצאת ההערכה
   */
  evaluateConditions(forecastData, userPreferences) {
    if (!forecastData || !userPreferences) {
      return {
        isIdeal: false,
        reason: 'Missing forecast data or user preferences',
        matchDetails: {},
        score: 0
      };
    }

    const matchDetails = {
      waveHeight: this.checkWaveHeight(forecastData.waveHeight, userPreferences.waveHeight),
      // תמיכה בשני פורמטים: windSpeed החדש או windDirection הישן
      wind: userPreferences.windSpeed 
        ? this.checkWindSpeed(forecastData.windSpeed, userPreferences.windSpeed)
        : this.checkWindDirection(forecastData.windDirectionDeg, userPreferences.windDirectionDeg),
      temperature: this.checkTemperature(forecastData.temperature, userPreferences.temperature)
    };

    // חישוב ציון התאמה
    const score = this.calculateMatchScore(matchDetails);
    
    // בדיקה האם כל התנאים מתאימים (התאמה מושלמת)
    const isPerfectMatch = Object.values(matchDetails).every(match => match.isMatch);
    
    // התאמה תחשב כאידיאלית אם יש לפחות 2 מתוך 3 תנאים מתאימים (score >= 66)
    // או התאמה מושלמת
    const isIdeal = score >= 66;

    return {
      isIdeal,
      isPerfectMatch,
      reason: isPerfectMatch ? 'Perfect match - all conditions ideal' : 
              isIdeal ? `Good match - ${score}% conditions match` : 
              this.getFailureReason(matchDetails),
      matchDetails,
      score
    };
  }

  /**
   * בדיקת גובה גלים
   * @param {number} waveHeight גובה הגל בתחזית
   * @param {Object} wavePrefs העדפות גובה גלים
   * @returns {Object}
   */
  checkWaveHeight(waveHeight, wavePrefs) {
    if (typeof waveHeight !== 'number' || waveHeight === null) {
      return {
        isMatch: false,
        reason: 'No wave height data',
        value: waveHeight,
        preferences: wavePrefs
      };
    }

    if (!wavePrefs || (!wavePrefs.min && !wavePrefs.max)) {
      return {
        isMatch: true,
        reason: 'No wave height preferences set',
        value: waveHeight,
        preferences: wavePrefs
      };
    }

    const min = wavePrefs.min || 0.5;
    const max = wavePrefs.max || 3.5;

    const isMatch = waveHeight >= min && waveHeight <= max;

    return {
      isMatch,
      reason: isMatch ? 
        `Wave height ${waveHeight}m is within range ${min}-${max}m` :
        `Wave height ${waveHeight}m is outside range ${min}-${max}m`,
      value: waveHeight,
      preferences: { min, max }
    };
  }

  /**
   * בדיקת מהירות רוח (חדש)
   * @param {number} windSpeed מהירות הרוח בתחזית (km/h)
   * @param {Object} windPrefs העדפות מהירות רוח
   * @returns {Object}
   */
  checkWindSpeed(windSpeed, windPrefs) {
    // אם המשתמש בחר "הכול" - תמיד מתאים
    if (!windPrefs || windPrefs.any === true) {
      return {
        isMatch: true,
        reason: 'User selected any wind speed',
        value: windSpeed,
        preferences: windPrefs
      };
    }

    if (typeof windSpeed !== 'number' || windSpeed === null) {
      return {
        isMatch: false,
        reason: 'No wind speed data',
        value: windSpeed,
        preferences: windPrefs
      };
    }

    const min = windPrefs.min || 0;
    const max = windPrefs.max || 50;

    const isMatch = windSpeed >= min && windSpeed <= max;

    return {
      isMatch,
      reason: isMatch ? 
        `Wind speed ${windSpeed} km/h is within range ${min}-${max} km/h` :
        `Wind speed ${windSpeed} km/h is outside range ${min}-${max} km/h`,
      value: windSpeed,
      preferences: { min, max }
    };
  }

  /**
   * בדיקת כיוון רוח (ישן - נשמר לתמיכה לאחור)
   * @param {number} windDirectionDeg כיוון הרוח בתחזית
   * @param {Object} windPrefs העדפות כיוון רוח
   * @returns {Object}
   */
  checkWindDirection(windDirectionDeg, windPrefs) {
    // אם המשתמש בחר "הכול" - תמיד מתאים
    if (!windPrefs || windPrefs.any === true) {
      return {
        isMatch: true,
        reason: 'User selected any wind direction',
        value: windDirectionDeg,
        preferences: windPrefs
      };
    }

    if (typeof windDirectionDeg !== 'number' || windDirectionDeg === null) {
      return {
        isMatch: false,
        reason: 'No wind direction data',
        value: windDirectionDeg,
        preferences: windPrefs
      };
    }

    const preferredValue = windPrefs.value || 180;
    
    // חישוב הפרש זוויות (shortest angular distance)
    let diff = Math.abs(windDirectionDeg - preferredValue);
    if (diff > 180) {
      diff = 360 - diff;
    }

    // Tolerance: ±15° perfect, ±30° close
    const isMatch = diff <= 30;
    const level = diff <= 15 ? 'perfect' : 'close';

    return {
      isMatch,
      level: isMatch ? level : 'none',
      reason: isMatch ? 
        `Wind direction ${windDirectionDeg}° is ${level} (preferred: ${preferredValue}°, diff: ${Math.round(diff)}°)` :
        `Wind direction ${windDirectionDeg}° is too far from preferred ${preferredValue}° (diff: ${Math.round(diff)}°)`,
      value: windDirectionDeg,
      preferences: { value: preferredValue },
      diff: Math.round(diff)
    };
  }

  /**
   * בדיקת טמפרטורה
   * @param {number} temperature טמפרטורה בתחזית
   * @param {Object} tempPrefs העדפות טמפרטורה
   * @returns {Object}
   */
  checkTemperature(temperature, tempPrefs) {
    // אם המשתמש בחר "הכול" - תמיד מתאים
    if (!tempPrefs || tempPrefs.any === true) {
      return {
        isMatch: true,
        reason: 'User selected any temperature',
        value: temperature,
        preferences: tempPrefs
      };
    }

    if (typeof temperature !== 'number' || temperature === null) {
      return {
        isMatch: false,
        reason: 'No temperature data',
        value: temperature,
        preferences: tempPrefs
      };
    }

    const min = tempPrefs.min || 15;
    const max = tempPrefs.max || 30;

    const isMatch = temperature >= min && temperature <= max;

    return {
      isMatch,
      reason: isMatch ? 
        `Temperature ${temperature}°C is within range ${min}-${max}°C` :
        `Temperature ${temperature}°C is outside range ${min}-${max}°C`,
      value: temperature,
      preferences: { min, max }
    };
  }


  /**
   * חישוב ציון התאמה (0-100)
   * @param {Object} matchDetails פרטי ההתאמה
   * @returns {number}
   */
  calculateMatchScore(matchDetails) {
    const conditions = Object.values(matchDetails);
    const matchingConditions = conditions.filter(condition => condition.isMatch).length;
    const totalConditions = conditions.length;
    
    return Math.round((matchingConditions / totalConditions) * 100);
  }

  /**
   * קבלת סיבת הכישלון
   * @param {Object} matchDetails פרטי ההתאמה
   * @returns {string}
   */
  getFailureReason(matchDetails) {
    const failures = [];
    
    if (!matchDetails.waveHeight.isMatch) {
      failures.push(matchDetails.waveHeight.reason);
    }
    
    if (!matchDetails.wind.isMatch) {
      failures.push(matchDetails.wind.reason);
    }
    
    if (!matchDetails.temperature.isMatch) {
      failures.push(matchDetails.temperature.reason);
    }

    return failures.join('; ');
  }

  /**
   * יצירת הודעת התראה מותאמת אישית
   * @param {string} beachName שם החוף
   * @param {Object} forecastData נתוני התחזית
   * @param {Object} evaluation תוצאת ההערכה
   * @returns {string}
   */
  createNotificationMessage(beachName, forecastData, evaluation) {
    if (!evaluation.isIdeal) {
      return `Conditions not ideal at ${beachName}`;
    }

    // Check if it's a perfect match (all conditions match)
    const score = evaluation.score || 0;
    const isPerfectMatch = evaluation.isPerfectMatch || score === 100;

    // Create main message based on match quality
    let mainMessage;
    if (isPerfectMatch) {
      mainMessage = `At ${beachName}, the sea is exactly to your taste, run to surf!`;
    } else {
      mainMessage = `At ${beachName}, the sea might interest you`;
    }

    // Add forecast details
    const details = [];
    
    if (forecastData.waveHeight !== undefined && forecastData.waveHeight !== null) {
      details.push(`Wave: ${forecastData.waveHeight}m`);
    }
    
    if (forecastData.windSpeed !== undefined && forecastData.windSpeed !== null) {
      details.push(`Wind: ${Math.round(forecastData.windSpeed)} km/h`);
    }
    
    if (forecastData.temperature !== undefined && forecastData.temperature !== null) {
      details.push(`Temp: ${forecastData.temperature}°C`);
    }

    // Combine main message with details
    if (details.length > 0) {
      return `${mainMessage} ${details.join(' • ')}`;
    }

    return mainMessage;
  }

  /**
   * Convert degrees to wind direction name
   * @param {number} degrees degrees (0-360)
   * @returns {string}
   */
  getWindDirectionName(degrees) {
    if (degrees >= 337.5 || degrees < 22.5) return 'N';
    if (degrees >= 22.5 && degrees < 67.5) return 'NE';
    if (degrees >= 67.5 && degrees < 112.5) return 'E';
    if (degrees >= 112.5 && degrees < 157.5) return 'SE';
    if (degrees >= 157.5 && degrees < 202.5) return 'S';
    if (degrees >= 202.5 && degrees < 247.5) return 'SW';
    if (degrees >= 247.5 && degrees < 292.5) return 'W';
    if (degrees >= 292.5 && degrees < 337.5) return 'NW';
    return 'Unknown';
  }

  /**
   * הערכה מקיפה עם יצירת הודעה
   * @param {string} beachName שם החוף
   * @param {Object} forecastData נתוני התחזית
   * @param {Object} userPreferences העדפות המשתמש
   * @returns {Object}
   */
  evaluateAndCreateMessage(beachName, forecastData, userPreferences) {
    const evaluation = this.evaluateConditions(forecastData, userPreferences);
    
    const message = this.createNotificationMessage(beachName, forecastData, evaluation);

    return {
      ...evaluation,
      message,
      beachName,
      forecastData: {
        waveHeight: forecastData.waveHeight,
        windSpeed: forecastData.windSpeed,
        temperature: forecastData.temperature
      }
    };
  }

  /**
   * ולידציה של העדפות משתמש
   * @param {Object} preferences העדפות המשתמש
   * @returns {Object} תוצאת הולידציה
   */
  validateUserPreferences(preferences) {
    const errors = [];
    const warnings = [];

    if (!preferences) {
      return { isValid: false, errors: ['No preferences provided'] };
    }

    // בדיקת גובה גלים
    if (preferences.waveHeight && !preferences.waveHeight.any) {
      const { min, max } = preferences.waveHeight;
      
      if (min !== undefined && (typeof min !== 'number' || min < 0.5 || min > 3.5)) {
        errors.push('Wave height min must be between 0.5-3.5 meters');
      }
      
      if (max !== undefined && (typeof max !== 'number' || max < 0.5 || max > 3.5)) {
        errors.push('Wave height max must be between 0.5-3.5 meters');
      }
      
      if (min !== undefined && max !== undefined && min >= max) {
        errors.push('Wave height min must be less than max');
      }
    }

    // בדיקת מהירות רוח (חדש)
    if (preferences.windSpeed && !preferences.windSpeed.any) {
      const { min, max } = preferences.windSpeed;
      
      if (min !== undefined && (typeof min !== 'number' || min < 0 || min > 200)) {
        errors.push('Wind speed min must be between 0-200 km/h');
      }
      
      if (max !== undefined && (typeof max !== 'number' || max < 0 || max > 200)) {
        errors.push('Wind speed max must be between 0-200 km/h');
      }
      
      if (min !== undefined && max !== undefined && min >= max) {
        errors.push('Wind speed min must be less than max');
      }
    }

    // בדיקת כיוון רוח (ישן - לתמיכה לאחור)
    if (preferences.windDirectionDeg && !preferences.windDirectionDeg.any) {
      const { value } = preferences.windDirectionDeg;
      
      if (value !== undefined && (typeof value !== 'number' || value < 0 || value > 360)) {
        errors.push('Wind direction must be between 0-360 degrees');
      }
    }

    // בדיקת טמפרטורה
    if (preferences.temperature && !preferences.temperature.any) {
      const { min, max } = preferences.temperature;
      
      if (min !== undefined && (typeof min !== 'number' || min < 10 || min > 35)) {
        errors.push('Temperature min must be between 10-35°C');
      }
      
      if (max !== undefined && (typeof max !== 'number' || max < 10 || max > 35)) {
        errors.push('Temperature max must be between 10-35°C');
      }
      
      if (min !== undefined && max !== undefined && min >= max) {
        errors.push('Temperature min must be less than max');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
}

module.exports = new IdealConditionsEvaluator();


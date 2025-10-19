const mongoose = require('mongoose');

// בדיקת ObjectId תקין
const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// ולידציה לשדות טקסט
const validateText = (text, minLength = 1, maxLength = 255, fieldName = 'field') => {
  if (typeof text !== 'string') {
    return { valid: false, error: `${fieldName} must be a string` };
  }
  
  const trimmed = text.trim();
  
  if (trimmed.length < minLength) {
    return { valid: false, error: `${fieldName} must be at least ${minLength} characters long` };
  }
  
  if (trimmed.length > maxLength) {
    return { valid: false, error: `${fieldName} must be no more than ${maxLength} characters long` };
  }
  
  return { valid: true, value: trimmed };
};

// ולידציה למספרים
const validateNumber = (value, min, max, fieldName = 'field') => {
  const num = Number(value);
  
  if (isNaN(num)) {
    return { valid: false, error: `${fieldName} must be a valid number` };
  }
  
  if (num < min || num > max) {
    return { valid: false, error: `${fieldName} must be between ${min} and ${max}` };
  }
  
  return { valid: true, value: num };
};

// ולידציה ספציפית לתחזיות
const validateForecastData = (data) => {
  const errors = [];
  const validated = {};

  // waveHeight (0-20)
  if (data.waveHeight !== undefined) {
    const waveValidation = validateNumber(data.waveHeight, 0, 20, 'waveHeight');
    if (!waveValidation.valid) {
      errors.push(waveValidation.error);
    } else {
      validated.waveHeight = waveValidation.value;
    }
  }

  // windSpeed (0-200)
  if (data.windSpeed !== undefined) {
    const windValidation = validateNumber(data.windSpeed, 0, 200, 'windSpeed');
    if (!windValidation.valid) {
      errors.push(windValidation.error);
    } else {
      validated.windSpeed = windValidation.value;
    }
  }

  // temperature (-10 to 50)
  if (data.temperature !== undefined) {
    const tempValidation = validateNumber(data.temperature, -10, 50, 'temperature');
    if (!tempValidation.valid) {
      errors.push(tempValidation.error);
    } else {
      validated.temperature = tempValidation.value;
    }
  }

  // waveDirection (0-360)
  if (data.waveDirection !== undefined) {
    const dirValidation = validateNumber(data.waveDirection, 0, 360, 'waveDirection');
    if (!dirValidation.valid) {
      errors.push(dirValidation.error);
    } else {
      validated.waveDirection = dirValidation.value;
    }
  }

  // windDirection (0-360)
  if (data.windDirection !== undefined) {
    const windDirValidation = validateNumber(data.windDirection, 0, 360, 'windDirection');
    if (!windDirValidation.valid) {
      errors.push(windDirValidation.error);
    } else {
      validated.windDirection = windDirValidation.value;
    }
  }

  // swellPeriod (1-30)
  if (data.swellPeriod !== undefined) {
    const swellValidation = validateNumber(data.swellPeriod, 1, 30, 'swellPeriod');
    if (!swellValidation.valid) {
      errors.push(swellValidation.error);
    } else {
      validated.swellPeriod = swellValidation.value;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    data: validated
  };
};

// פונקציות עזר לתגובות סטנדרטיות
const successResponse = (data, statusCode = 200) => ({
  status: statusCode,
  body: { ok: true, data }
});

const errorResponse = (message, code = 'VALIDATION_ERROR', statusCode = 400) => ({
  status: statusCode,
  body: { ok: false, error: { code, message } }
});

module.exports = {
  isValidObjectId,
  validateText,
  validateNumber,
  validateForecastData,
  successResponse,
  errorResponse
};

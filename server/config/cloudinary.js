// server/config/cloudinary.js
const cloudinary = require('cloudinary').v2;

// הגדרת תצורת Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true // תמיד להשתמש ב-HTTPS
});

/**
 * מדיניות העלאה בטוחה - Signed Upload
 * @param {Buffer} fileBuffer - קובץ כ-buffer
 * @param {Object} options - אפשרויות העלאה
 * @returns {Promise} תוצאת ההעלאה
 */
const uploadImage = async (fileBuffer, options = {}) => {
  const defaultOptions = {
    folder: 'surfpoint/posts', // תיקייה מוגדרת
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'], // פורמטים מותרים
    max_bytes: 5 * 1024 * 1024, // 5MB מקסימום
    quality: 'auto:good', // איכות אוטומטית
    fetch_format: 'auto', // פורמט אוטומטי
    flags: 'progressive', // טעינה הדרגתית
    moderation: 'manual' // אישור ידני (אופציונלי)
  };

  const uploadOptions = { ...defaultOptions, ...options };

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    ).end(fileBuffer);
  });
};

/**
 * העלאת וידאו
 * @param {Buffer} fileBuffer - קובץ וידאו כ-buffer
 * @param {Object} options - אפשרויות העלאה
 * @returns {Promise} תוצאת ההעלאה
 */
const uploadVideo = async (fileBuffer, options = {}) => {
  const defaultOptions = {
    folder: 'surfpoint/videos',
    resource_type: 'video',
    allowed_formats: ['mp4', 'mov', 'avi', 'webm'],
    max_bytes: 30 * 1024 * 1024, // 30MB מקסימום
    quality: 'auto:good',
    video_codec: 'h264',
    moderation: 'manual'
  };

  const uploadOptions = { ...defaultOptions, ...options };

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    ).end(fileBuffer);
  });
};

/**
 * מחיקת קובץ מ-Cloudinary
 * @param {string} publicId - מזהה ציבורי של הקובץ
 * @param {string} resourceType - סוג המשאב (image/video)
 * @returns {Promise} תוצאת המחיקה
 */
const deleteFile = async (publicId, resourceType = 'image') => {
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType
    });
    return result;
  } catch (error) {
    throw error;
  }
};

/**
 * יצירת URL חתום לעיצוב תמונה
 * @param {string} publicId - מזהה ציבורי
 * @param {Object} transformations - טרנספורמציות
 * @returns {string} URL חתום
 */
const getOptimizedUrl = (publicId, transformations = {}) => {
  const defaultTransformations = {
    quality: 'auto:good',
    fetch_format: 'auto',
    flags: 'progressive'
  };

  const finalTransformations = { ...defaultTransformations, ...transformations };
  
  return cloudinary.url(publicId, finalTransformations);
};

/**
 * יצירת חתימה לעיצוב העלאה לא חתומה (אם נדרש)
 * @param {Object} params - פרמטרים להעלאה
 * @returns {Object} חתימה ו-timestamp
 */
const generateSignature = (params) => {
  const timestamp = Math.round(new Date().getTime() / 1000);
  const paramsWithTimestamp = { ...params, timestamp };
  
  const signature = cloudinary.utils.api_sign_request(
    paramsWithTimestamp,
    process.env.CLOUDINARY_API_SECRET
  );
  
  return {
    signature,
    timestamp,
    api_key: process.env.CLOUDINARY_API_KEY,
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME
  };
};

module.exports = {
  cloudinary,
  uploadImage,
  uploadVideo,
  deleteFile,
  getOptimizedUrl,
  generateSignature
};

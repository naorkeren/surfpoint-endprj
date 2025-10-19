// src/lib/cloudinary.js
// יוטיליטי לבניית URLs של Cloudinary עם אופטימיזציות אוטומטיות

const cloud = 'dgepat7za';

/**
 * יוצר URL מותאם של Cloudinary לתמונה
 * @param {string} publicId - המזהה הציבורי של התמונה ב-Cloudinary
 * @param {Object} options - אפשרויות עיצוב התמונה
 * @param {number} options.w - רוחב התמונה בפיקסלים (ברירת מחדל: 600)
 * @param {number} options.h - גובה התמונה בפיקסלים (ברירת מחדל: 360)
 * @param {string} options.crop - סוג החיתוך (ברירת מחדל: 'fill')
 * @param {string} options.gravity - נקודת המיקוד בחיתוך (ברירת מחדל: 'auto')
 * @returns {string} URL מלא של התמונה המותאמת
 */
export const cldImg = (publicId, { w = 600, h = 360, crop = 'fill', gravity = 'auto' } = {}) => {
  if (!cloud) {
    console.warn('VITE_CLOUDINARY_CLOUD_NAME is not defined in environment variables');
    return '/placeholder.svg'; // fallback לתמונת ברירת מחדל
  }

  if (!publicId) {
    return '/placeholder.svg'; // fallback אם אין publicId
  }

  return `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_auto,c_${crop},g_${gravity},w_${w},h_${h}/${publicId}`;
};

/**
 * יוצר URL לתמונה בגודל קטן (תמונות ממוזערות)
 * @param {string} publicId - המזהה הציבורי של התמונה
 * @returns {string} URL של תמונה ממוזערת
 */
export const cldImgThumb = (publicId) => 
  cldImg(publicId, { w: 300, h: 200, crop: 'fill', gravity: 'auto' });

/**
 * יוצר URL לתמונה בגודל בינוני (כרטיסי חופים)
 * @param {string} publicId - המזהה הציבורי של התמונה
 * @returns {string} URL של תמונה בגודל בינוני
 */
export const cldImgMedium = (publicId) => 
  cldImg(publicId, { w: 600, h: 360, crop: 'fill', gravity: 'auto' });

/**
 * יוצר URL לתמונה בגודל גדול (דפי פרטים)
 * @param {string} publicId - המזהה הציבורי של התמונה
 * @returns {string} URL של תמונה בגודל גדול
 */
export const cldImgLarge = (publicId) => 
  cldImg(publicId, { w: 1200, h: 650, crop: 'fill', gravity: 'auto' });

/**
 * יוצר URL לתמונה ברזולוציה גבוהה למכשירים עם צפיפות גבוהה
 * @param {string} publicId - המזהה הציבורי של התמונה
 * @param {Object} options - אפשרויות עיצוב התמונה
 * @returns {string} URL של תמונה ברזולוציה גבוהה
 */
export const cldImgHiDPI = (publicId, options = {}) => 
  cldImg(publicId, { ...options, dpr: 'auto' });

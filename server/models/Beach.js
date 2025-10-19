// ייבוא mongoose מהחיבור למסד הנתונים
const { mongoose } = require('../db');

// הגדרת סכמת החוף במסד הנתונים MongoDB
// הסכמה מגדירה את המבנה והאילוצים של כל רשומת חוף במערכת
const beachSchema = new mongoose.Schema(
  {
    // שם החוף - שדה חובה
    name: {
      type: String, // סוג הנתון - מחרוזת
      required: true, // שדה חובה - כל חוף חייב שם
      trim: true, // הסרת רווחים מיותרים
    },
    // מזהה ייחודי לחוף (לשימוש ב-URLs)
    slug: {
      type: String, // סוג הנתון - מחרוזת
      trim: true, // הסרת רווחים מיותרים
      unique: true, // ערך ייחודי - לא יכול להיות שני חופים עם אותו slug
      sparse: true // מאפשר null/undefined אבל אם יש ערך הוא חייב להיות יחודי
    },
    // מיקום החוף (עיר/אזור)
    location: {
      type: String, // סוג הנתון - מחרוזת
      trim: true, // הסרת רווחים מיותרים
    },
    // אזור החוף (צפון/דרום/מרכז)
    region: {
      type: String, // סוג הנתון - מחרוזת
      trim: true, // הסרת רווחים מיותרים
    },
    // תיאור החוף
    description: {
      type: String, // סוג הנתון - מחרוזת
      trim: true, // הסרת רווחים מיותרים
    },
    // האם יש מצלמה בחוף
    hasCamera: {
      type: Boolean, // סוג הנתון - בוליאני
      default: false, // ברירת מחדל - אין מצלמה
    },
    // תמונת החוף (מ-Cloudinary)
    image: {
      publicId: String, // מזהה התמונה ב-Cloudinary
      url: String // כתובת ה-URL של התמונה
    },
    // קואורדינטות GPS של החוף
    coordinates: {
      latitude: Number, // קו רוחב
      longitude: Number // קו אורך
    },
    // מספר הכוכבים שהחוף קיבל - כמה משתמשים אהבו את החוף
    starsCount: { type: Number, default: 0, min: 0 },
    // ממוצע דירוגים (0.00-5.00)
    averageRating: { 
      type: Number, 
      default: 0.00, 
      min: 0, 
      max: 5 
    },
    // מספר כולל של דירוגים
    totalRatings: { 
      type: Number, 
      default: 0, 
      min: 0 
    }
  },
  {
    // הגדרות נוספות לסכמה
    timestamps: true, // הוספה אוטומטית של שדות createdAt ו-updatedAt
    collection: 'Beaches', // שם הקולקציה במסד הנתונים
  }
);

// ייצוא המודל לשימוש בקבצים אחרים במערכת
module.exports = mongoose.model('Beach', beachSchema);

// ייבוא mongoose מהחיבור למסד הנתונים
const { mongoose } = require('../db');

// הגדרת סכמת התחזית במסד הנתונים MongoDB
// הסכמה מגדירה את המבנה והאילוצים של כל רשומת תחזית גלישה במערכת
const surfForecastSchema = new mongoose.Schema(
  {
    // מזהה החוף שהתחזית מתייחסת אליו
    beachId: {
      type: mongoose.Schema.Types.ObjectId, // סוג הנתון - ObjectId של MongoDB
      ref: 'Beach', // הפניה למודל Beach
      required: true, // שדה חובה - כל תחזית חייבת להיות קשורה לחוף
      index: true, // יצירת אינדקס לחיפוש מהיר לפי חוף
    },
    // גובה הגלים במטרים
    waveHeight: {
      type: Number, // סוג הנתון - מספר
      required: true, // שדה חובה - גובה הגלים הוא נתון חיוני
    },
    // מהירות הרוח בקמ"ש
    windSpeed: {
      type: Number, // סוג הנתון - מספר
      required: true, // שדה חובה - מהירות הרוח היא נתון חיוני
    },
    // טמפרטורת המים או האוויר במעלות צלזיוס
    temperature: {
      type: Number, // סוג הנתון - מספר
    },
    // תאריך התחזית
    forecastDate: {
      type: Date, // סוג הנתון - תאריך
      required: true, // שדה חובה - כל תחזית חייבת תאריך
      index: true, // יצירת אינדקס לחיפוש מהיר לפי תאריך
    },
    // שעת התחלת בלוק התחזית (0-23)
    hourBlockStart: {
      type: Number, // סוג הנתון - מספר
      required: true, // שדה חובה - שעת התחזית היא חיונית
    },
    // מקור התחזית (Open-Meteo, NOAA וכו')
    source: {
      type: String, // סוג הנתון - מחרוזת
      required: true, // שדה חובה - צריך לדעת מאיפה הגיעה התחזית
    },
    // תאריך ושעה שבה התחזית נטענה למערכת
    ingestedAt: {
      type: Date, // סוג הנתון - תאריך
    },
    // יחידות המידה של הנתונים
    units: {
      type: Object, // סוג הנתון - אובייקט
    },
    // כיוון הרוח במעלות (0-360)
    windDirectionDeg: {
      type: Number, // סוג הנתון - מספר
    },
    // כיוון הגלים במעלות (0-360)
    waveDirectionDeg: {
      type: Number, // סוג הנתון - מספר
    },
    // תקופת הגלים בשניות
    wavePeriodSec: {
      type: Number, // סוג הנתון - מספר
    },
  },
  { 
    // הגדרות נוספות לסכמה
    timestamps: true, // הוספה אוטומטית של שדות createdAt ו-updatedAt
    collection: 'SurfForecasts' // שם הקולקציה במסד הנתונים
  }
);

// יצירת אינדקסים מורכבים לחיפושים יעילים
// אינדקס מורכב לחיפוש לפי חוף ותאריך
surfForecastSchema.index({ beachId: 1, forecastDate: 1 });
// אינדקס מורכב לחיפוש לפי חוף ושעה
surfForecastSchema.index({ beachId: 1, hourBlockStart: 1 });
// אינדקס ייחודי מורכב למניעת כפילויות
// מבטיח שלא יהיו שתי תחזיות זהות לאותו חוף, תאריך ומקור
surfForecastSchema.index({ beachId: 1, forecastDate: 1, source: 1 }, { unique: true });

// ייצוא המודל לשימוש בקבצים אחרים במערכת
module.exports = mongoose.model('SurfForecast', surfForecastSchema);

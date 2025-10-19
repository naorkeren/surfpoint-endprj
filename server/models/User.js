// ייבוא mongoose מהחיבור למסד הנתונים
const { mongoose } = require('../db');

// הגדרת סכמת המשתמש במסד הנתונים MongoDB
// הסכמה מגדירה את המבנה והאילוצים של כל רשומת משתמש במערכת
const userSchema = new mongoose.Schema(
  {
    // שדה אימייל - מזהה ייחודי של המשתמש במערכת
    email: {
      type: String, // סוג הנתון - מחרוזת
      required: true, // שדה חובה - לא ניתן ליצור משתמש בלי אימייל
      lowercase: true, // המרה אוטומטית לאותיות קטנות לשמירה עקבית
      trim: true, // הסרת רווחים מיותרים בתחילה ובסוף
    },
    // סיסמה מוצפנת - לא שומרים סיסמה רגילה אלא hash מוצפן
    passwordHash: {
      type: String, // סוג הנתון - מחרוזת
      required: true, // שדה חובה - כל משתמש חייב סיסמה
    },
    // שם מלא של המשתמש - לא חובה
    fullName: {
      type: String, // סוג הנתון - מחרוזת
      trim: true, // הסרת רווחים מיותרים
    },
    // תפקיד המשתמש במערכת - משתמש רגיל או מנהל
    role: {
      type: String, // סוג הנתון - מחרוזת
      enum: ['User', 'Admin'], // רק ערכים אלה מותרים
      default: 'User', // ברירת מחדל - משתמש רגיל
      index: true, // יצירת אינדקס לחיפוש מהיר לפי תפקיד
    },
    // תאריך הצטרפות למערכת
    dateJoined: {
      type: Date, // סוג הנתון - תאריך
      default: Date.now, // ברירת מחדל - התאריך הנוכחי
    },
    // העדפות המשתמש לתנאי גלישה - משמשות לסינון והתראות
    preferences: {
      // גובה גלים במטרים (0.5-3.5)
      waveHeight: {
        min: { type: Number, min: 0.5, max: 3.5, default: 0.5 }, // גובה מינימלי רצוי
        max: { type: Number, min: 0.5, max: 3.5, default: 3.5 }, // גובה מקסימלי רצוי
        any: { type: Boolean, default: false } // אם true = לא משנה גובה גלים
      },
      // כיוון רוח במעלות (0-360) - ערך בודד (deprecated)
      windDirectionDeg: {
        value: { type: Number, min: 0, max: 360, default: 0 }, // כיוון רוח מועדף
        any: { type: Boolean, default: true } // ברירת מחדל = לא משנה
      },
      // מהירות רוח בקמ"ש (0-200) - טווח
      windSpeed: {
        min: { type: Number, min: 0, max: 200, default: 0 }, // מהירות רוח מינימלית
        max: { type: Number, min: 0, max: 200, default: 50 }, // מהירות רוח מקסימלית
        any: { type: Boolean, default: true } // ברירת מחדל = לא משנה
      },
      // טמפרטורה במעלות צלזיוס (10-35)
      temperature: {
        min: { type: Number, min: 10, max: 35, default: 15 }, // טמפרטורה מינימלית
        max: { type: Number, min: 10, max: 35, default: 30 }, // טמפרטורה מקסימלית
        any: { type: Boolean, default: true } // ברירת מחדל = לא משנה
      },
      // תאריך עדכון אחרון של ההעדפות
      updatedAt: { type: Date, default: Date.now }
    },
    // מיקום המשתמש והגדרות קרבה
    location: {
      // המיקום האחרון הידוע של המשתמש
      lastLocation: {
        latitude: { type: Number, min: -90, max: 90 }, // קו רוחב (צפון/דרום)
        longitude: { type: Number, min: -180, max: 180 } // קו אורך (מזרח/מערב)
      },
      // תאריך עדכון אחרון של המיקום
      lastLocationUpdatedAt: { type: Date },
      // רדיוס קרבה להתראות (בקילומטרים)
      proximityRadius: { 
        type: Number, 
        default: 5, // ברירת מחדל - 5 ק"מ
        min: 0.5, // מינימום - 500 מטר
        max: 50 // מקסימום - 50 ק"מ
      },
      // האם לאפשר התראות קרבה
      allowProximityNotifications: { 
        type: Boolean, 
        default: false // ברירת מחדל - לא לאפשר התראות קרבה
      }
    }
  },
  { 
    // הגדרות נוספות לסכמה
    timestamps: true, // הוספה אוטומטית של שדות createdAt ו-updatedAt
    collection: 'Users' // שם הקולקציה במסד הנתונים
  }
);

// יצירת אינדקס ייחודי על שדה האימייל
// זה מבטיח שלא יהיו שני משתמשים עם אותו אימייל במסד הנתונים
// האינדקס גם מאיץ חיפושים לפי אימייל
userSchema.index({ email: 1 }, { unique: true });

// ייצוא המודל לשימוש בקבצים אחרים במערכת
module.exports = mongoose.model('User', userSchema);

// ייבוא ספריות נדרשות לניהול מועדפים
const express = require('express'); // ספריית Express לניהול API routes
const router = express.Router(); // יצירת router instance לניהול נתיבי API
const Favourite = require('../models/Favourite'); // מודל MongoDB למועדפים
const { authenticateToken } = require('../authMiddleware'); // middleware לאימות משתמשים מחוברים
const mongoose = require('mongoose'); // ספריית MongoDB לבדיקת תקינות ObjectId

// GET /api/favourites – קבלת רשימת המועדפים של המשתמש המחובר
// דורש אימות - רק משתמשים מחוברים יכולים לראות את המועדפים שלהם
router.get('/', authenticateToken, async (req, res) => {
  try {
    // חילוץ מזהה המשתמש מה-JWT token (נמצא ב-req.user אחרי אימות)
    const userId = req.user.sub;
    
    // חיפוש כל המועדפים של המשתמש עם פרטי החוף המלאים
    // populate מחבר את ה-beachId לפרטי החוף האמיתיים מהמודל Beach
    const favourites = await Favourite.find({ userId })
      .populate('beachId', 'name location description region image hasCamera coordinates starsCount')
      .sort({ createdAt: -1 }); // מיון לפי תאריך הוספה - החדשים ראשונים
    
    // סינון מועדפים שהחוף שלהם עדיין קיים במסד הנתונים
    // זה חשוב למקרה שחוף נמחק אבל המועדף נשאר במסד
    const validFavourites = favourites.filter(fav => fav.beachId);
    
    // בניית מבנה נתונים מותאם לפרונט עם כל הפרטים הנדרשים
    // זה עוזר לפרונט לקבל את הנתונים בפורמט נוח לשימוש
    const enrichedFavourites = validFavourites.map(fav => ({
      _id: fav._id, // מזהה המועדף
      beachId: fav.beachId._id, // מזהה החוף
      beach: {
        name: fav.beachId.name, // שם החוף
        location: fav.beachId.location, // מיקום החוף
        region: fav.beachId.region, // אזור החוף
        description: fav.beachId.description, // תיאור החוף
        hasCamera: fav.beachId.hasCamera, // האם יש מצלמה
        image: fav.beachId.image, // תמונת החוף
        coordinates: fav.beachId.coordinates, // קואורדינטות GPS
        starsCount: fav.beachId.starsCount || 0 // מספר הכוכבים (ברירת מחדל 0)
      },
      addedAt: fav.createdAt // תאריך הוספה למועדפים
    }));
    
    // החזרת תגובה מוצלחת עם הנתונים המעובדים
    res.json({ 
      ok: true, // סטטוס הצלחה
      data: enrichedFavourites, // הנתונים המעובדים
      count: enrichedFavourites.length // מספר המועדפים
    });
  } catch (error) {
    // טיפול בשגיאות - החזרת שגיאה 500 עם הודעת השגיאה
    res.status(500).json({ ok: false, error: error.message });
  }
});

// POST /api/favourites – הוספת חוף חדש למועדפים של המשתמש
// הפונקציה היא idempotent - אם החוף כבר במועדפים, לא תיצור כפילות
// דורש אימות - רק משתמשים מחוברים יכולים להוסיף מועדפים
router.post('/', authenticateToken, async (req, res) => {
  try {
    // חילוץ מזהה החוף מהבקשה ומזהה המשתמש מה-JWT
    const { beachId } = req.body; // מזהה החוף מהבקשה
    const userId = req.user.sub; // מזהה המשתמש מה-token
    
    // בדיקת תקינות - וידוא שמזהה החוף נשלח
    if (!beachId) {
      return res.status(400).json({ ok: false, error: 'beachId is required' });
    }
    
    // בדיקת תקינות פורמט ObjectId של MongoDB
    if (!mongoose.Types.ObjectId.isValid(beachId)) {
      return res.status(400).json({ ok: false, error: 'Invalid beachId format' });
    }
    
    // בדיקה אם החוף כבר קיים במועדפים של המשתמש
    // זה מבטיח שהפונקציה תהיה idempotent - לא תיצור כפילויות
    const existingFavourite = await Favourite.findOne({ userId, beachId })
      .populate('beachId', 'name location description region image');
    
    // אם החוף כבר במועדפים - החזרת הסטטוס הקיים
    if (existingFavourite) {
      // החזרת 200 אם כבר קיים - idempotent behavior
      return res.status(200).json({ 
        ok: true, 
        data: existingFavourite,
        message: 'Beach is already in favourites'
      });
    }
    
    // וידוא שהחוף קיים במסד הנתונים לפני הוספה למועדפים
    const Beach = require('../models/Beach');
    const beach = await Beach.findById(beachId);
    if (!beach) {
      return res.status(404).json({ ok: false, error: 'Beach not found' });
    }
    
    // יצירת רשומה חדשה של מועדף במסד הנתונים
    const favourite = new Favourite({
      userId, // מזהה המשתמש
      beachId // מזהה החוף
    });
    
    // שמירת המועדף החדש במסד הנתונים
    await favourite.save();
    // טעינת פרטי החוף המלאים למועדף החדש
    await favourite.populate('beachId', 'name location description region image');
    
    // החזרת תגובה מוצלחת עם קוד 201 (Created)
    res.status(201).json({ ok: true, data: favourite });
  } catch (error) {
    // טיפול בשגיאות ספציפיות של MongoDB
    if (error.name === 'ValidationError') {
      return res.status(400).json({ ok: false, error: error.message });
    }
    // טיפול בשגיאת כפילות (duplicate key) - fallback idempotent
    if (error.code === 11000) { // Duplicate key error - fallback idempotent
      const existingFavourite = await Favourite.findOne({ userId, beachId })
        .populate('beachId', 'name location description region image');
      return res.status(200).json({ 
        ok: true, 
        data: existingFavourite,
        message: 'Beach is already in favourites'
      });
    }
    // טיפול בשגיאות כלליות
    res.status(500).json({ ok: false, error: error.message });
  }
});

// DELETE /api/favourites/:beachId – הסרת חוף מהמועדפים של המשתמש
// דורש אימות - רק משתמשים מחוברים יכולים להסיר מועדפים
// המזהה של החוף מגיע כפרמטר בנתיב (URL parameter)
router.delete('/:beachId', authenticateToken, async (req, res) => {
  try {
    // חילוץ מזהה החוף מפרמטרי הנתיב ומזהה המשתמש מה-JWT
    const { beachId } = req.params; // מזהה החוף מהנתיב
    const userId = req.user.sub; // מזהה המשתמש מה-token
    
    // בדיקת תקינות פורמט ObjectId של MongoDB
    if (!mongoose.Types.ObjectId.isValid(beachId)) {
      return res.status(400).json({ ok: false, error: 'Invalid beachId format' });
    }
    
    // חיפוש ומחיקה של המועדף במסד הנתונים
    // findOneAndDelete מוצא את הרשומה ומוחק אותה בפעולה אחת
    const favourite = await Favourite.findOneAndDelete({ userId, beachId });
    
    // בדיקה אם המועדף נמצא והוסר בהצלחה
    if (!favourite) {
      return res.status(404).json({ ok: false, error: 'Beach not found in favourites' });
    }
    
    // החזרת תגובה מוצלחת עם הודעת אישור
    res.json({ 
      ok: true, 
      data: { 
        message: 'Beach removed from favourites successfully', 
        beachId 
      } 
    });
  } catch (error) {
    // טיפול בשגיאות - החזרת שגיאה 500 עם הודעת השגיאה
    res.status(500).json({ ok: false, error: error.message });
  }
});

// ייצוא ה-router לשימוש בשרת הראשי
module.exports = router;

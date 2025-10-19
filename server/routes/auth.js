// ייבוא ספריות נדרשות לניהול אימות והרשאות
const router = require('express').Router(); // יצירת router instance לניהול נתיבי API
const bcrypt = require('bcryptjs'); // ספרייה להצפנת סיסמאות
const jwt = require('jsonwebtoken'); // ספרייה ליצירת ובדיקת JWT tokens
const { connect } = require('../db'); // חיבור למסד הנתונים
const User = require('../models/User'); // מודל המשתמש
// מוודא חיבור למסד הנתונים (אם לא כבר מחובר על ידי server.js)
connect().catch(console.error);
const { authenticateToken } = require('../authMiddleware'); // middleware לאימות משתמשים מחוברים

// פונקציה עזר: יוצרת JWT token עם כל המידע הנדרש על המשתמש
// הפונקציה מקבלת פרטי משתמש ומחזירה token מוצפן תקף ל-7 ימים
function signToken({ sub, name, email, role }) {
  // יצירת JWT עם פרטי המשתמש, סוד ההצפנה ותוקף של 7 ימים
  return jwt.sign({ id: sub, sub, name, email, role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}
// POST /api/auth/register – הרשמת משתמש חדש למערכת
// הנתיב מטפל בהרשמה: בדיקת אימייל ייחודי, הצפנת סיסמה, יצירת משתמש והחזרת JWT token
router.post('/register', async (req, res) => {
  // חילוץ פרטי המשתמש מהבקשה
  const { email, password, fullName } = req.body;
  
  // בדיקת תקינות - וידוא שאימייל וסיסמה נשלחו
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    // בדיקה אם המשתמש כבר קיים במסד הנתונים
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Email already in use' });
    }

    // הצפנת הסיסמה עם salt rounds של 10
    const hash = await bcrypt.hash(password, 10);
    // יצירת משתמש חדש במסד הנתונים
    const userDoc = await User.create({ email, passwordHash: hash, fullName: fullName || undefined });
    // המרת מזהה המשתמש למחרוזת
    const userId = userDoc._id.toString();
    // יצירת JWT token עם פרטי המשתמש
    const token = signToken({ 
      sub: userId, // מזהה המשתמש
      name: fullName || email.split('@')[0], // שם מלא או חלק מהאימייל
      email, // אימייל המשתמש
      role: userDoc.role // תפקיד המשתמש
    });
    // החזרת ה-token למשתמש
    return res.json({ token });
  } catch (err) {
    // טיפול בשגיאות - רישום שגיאה והחזרת הודעת שגיאה כללית
    console.error('Register error', err);
    return res.status(500).json({ message: 'Server error' });
  }
});


// POST /api/auth/login – התחברות משתמש קיים למערכת
// הנתיב מטפל בהתחברות: בדיקת אימייל וסיסמה מול הנתונים במסד, יצירת JWT token אם תקין
router.post('/login', async (req, res) => {
  // חילוץ פרטי ההתחברות מהבקשה
  const { email, password } = req.body;
  
  // בדיקת תקינות - וידוא שאימייל וסיסמה נשלחו
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  
  try {
    // חיפוש המשתמש במסד הנתונים לפי אימייל
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }
    
    // בדיקת הסיסמה - השוואת הסיסמה שהוזנה עם ה-hash השמור
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }
    
    // יצירת JWT token עם פרטי המשתמש המחובר
    const token = signToken({ 
      sub: user._id.toString(), // מזהה המשתמש
      name: user.fullName || email.split('@')[0], // שם מלא או חלק מהאימייל
      email, // אימייל המשתמש
      role: user.role // תפקיד המשתמש
    });
    
    // החזרת ה-token למשתמש
    return res.json({ token });
  } catch (err) {
    // טיפול בשגיאות - רישום שגיאה והחזרת הודעת שגיאה כללית
    console.error('Login error', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/signout – יציאה מהמערכת
// הנתיב מחזיר תשובה חיובית בלבד, ללא טיפול נוסף בצד השרת
// הסיבה: ההזדהות מבוססת על JWT tokens שמוחזקים בצד הלקוח
router.post('/signout', (_, res) => {
  // החזרת תשובה חיובית - הלקוח אחראי למחיקת ה-token
  return res.json({ ok: true });
});

// GET /api/auth/me – קבלת פרטי המשתמש הנוכחי
// הנתיב דורש אימות ומחזיר את פרטי המשתמש מה-JWT token
router.get('/me', authenticateToken, (req, res) => {
  // חילוץ פרטי המשתמש מה-JWT token (שנמצא ב-req.user אחרי אימות)
  const { name, email, role } = req.user;
  // החזרת פרטי המשתמש ללקוח
  return res.json({ name, email, role });
});

// ייצוא ה-router לשימוש בשרת הראשי
module.exports = router;

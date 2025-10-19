// ייבוא ספריות נדרשות לניהול חופים ותחזיות
const router = require('express').Router(); // יצירת router instance לניהול נתיבי API
const { connect } = require('../db'); // חיבור למסד הנתונים
const Beach = require('../models/Beach'); // מודל החוף
const SurfForecast = require('../models/SurfForecast'); // מודל התחזיות
const { authenticateToken, requireAdmin, optionalAuth } = require('../authMiddleware'); // middleware לאימות והרשאות
const { isValidObjectId, validateText, successResponse, errorResponse } = require('../utils/validation'); // פונקציות עזר לוולידציה

const { Types: { ObjectId } } = require('mongoose'); // ייבוא ObjectId מ-Mongoose

// פונקציה לבניית צינור אגריגציה בסיסי לחופים
// הפונקציה בונה pipeline של MongoDB שמצרף לכל חוף את התחזית האחרונה והדיווח האחרון
// זה מאפשר לקבל מידע מקיף על כל חוף בפעולה אחת
function buildBasePipeline(match = {}, userId = null) {
  return [
    // שלב ראשון: סינון חופים לפי התנאים הנדרשים
    { $match: match },
    {
      // שלב שני: חיבור התחזית האחרונה לכל חוף
      $lookup: {
        from: "SurfForecasts", // שם הקולקציה של התחזיות
        let: { bid: "$_id", now: new Date() }, // משתנים לשימוש ב-pipeline הפנימי
        pipeline: [
          // סינון תחזיות: רק תחזיות של החוף הנוכחי, מ-Open-Meteo, ולא עתידיות
          { $match: { $expr: { $and: [
            { $eq: ["$beachId", "$$bid"] }, // תחזיות של החוף הנוכחי
            { $eq: ["$source", "open-meteo"] }, // רק מ-Open-Meteo
            { $lte: ["$forecastDate", "$$now"] } // לא עתידיות
          ]}} },
          { $sort: { forecastDate: -1 } }, // מיון לפי תאריך יורד (החדשה ראשונה)
          { $limit: 1 }, // רק התחזית האחרונה
          { $project: { _id: 0, waveHeight: 1, windSpeed: 1, temperature: 1, wavePeriodSec: 1, forecastDate: 1 } } // בחירת שדות נדרשים
        ],
        as: "latestForecast" // שם השדה שיכיל את התחזית
      }
    },
    // הוספת lookup לדיווח האחרון (מ-6 השעות האחרונות)
    {
      $lookup: {
        from: "UserReports",
        let: { bid: "$_id", sixHoursAgo: new Date(Date.now() - 6 * 60 * 60 * 1000) },
        pipeline: [
          { $match: { $expr: { $and: [
            { $eq: ["$beachId", "$$bid"] },
            { $gte: ["$createdAt", "$$sixHoursAgo"] }
          ]}} },
          { $sort: { createdAt: -1 } },
          { $limit: 1 },
          { $project: { 
            _id: 0, 
            text: 1, 
            reportText: 1, 
            createdAt: 1,
            userId: 1
          } }
        ],
        as: "latestReport"
      }
    },
    // הוספת ספירת דיווחים ב-6 שעות האחרונות
    {
      $lookup: {
        from: "UserReports",
        let: { bid: "$_id", sixHoursAgo: new Date(Date.now() - 6 * 60 * 60 * 1000) },
        pipeline: [
          { $match: { $expr: { $and: [
            { $eq: ["$beachId", "$$bid"] },
            { $gte: ["$createdAt", "$$sixHoursAgo"] }
          ]}} },
          { $count: "count" }
        ],
        as: "reportsCount"
      }
    },
    // הוספת lookup לנתוני דירוג
    {
      $lookup: {
        from: "BeachRatings",
        let: { bid: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$beachId", "$$bid"] } } },
          { $group: {
              _id: null,
              averageRating: { $avg: "$rating" },
              totalRatings: { $sum: 1 }
            }
          }
        ],
        as: "ratingStats"
      }
    },
    // הוספת lookup לנתוני מועדפים (אם המשתמש מחובר)
    {
      $lookup: {
        from: "BeachStars",
        let: { bid: "$_id", userId: userId ? new ObjectId(userId) : null },
        pipeline: [
          { $match: { $expr: { $and: [
            { $eq: ["$beachId", "$$bid"] },
            ...(userId ? [{ $eq: ["$userId", "$$userId"] }] : [])
          ]}} },
          { $limit: 1 }
        ],
        as: "userStar"
      }
    },
    { $addFields: { 
      latestForecast: { $first: "$latestForecast" },
      latestReport: { $first: "$latestReport" },
      reportsCountLast12h: { $ifNull: [{ $first: "$reportsCount.count" }, 0] },
      averageRating: { $ifNull: [{ $first: "$ratingStats.averageRating" }, 0] },
      totalRatings: { $ifNull: [{ $first: "$ratingStats.totalRatings" }, 0] },
      // אם אין userId - תמיד false, אחרת בודקים אם יש כוכב
      isStarred: userId ? { $gt: [{ $size: "$userStar" }, 0] } : false,
      isFavourite: userId ? { $gt: [{ $size: "$userStar" }, 0] } : false
    } },
    {
      $project: {
        beachID: '$_id',
        name: 1,
        location: 1,
        region: 1,
        image: 1,
        hasCamera: 1,
        starsCount: 1, // הוספנו את הכוכבים
        // השדות הישנים לתאימות לאחור
        waveHeight: '$latestForecast.waveHeight',
        windSpeed: '$latestForecast.windSpeed',
        forecastDate: '$latestForecast.forecastDate',
        // השדה החדש
        latestForecast: 1,
        // הדיווח האחרון
        latestReport: 1,
        // ספירת דיווחים ב-12 שעות האחרונות
        reportsCountLast12h: 1,
        // נתוני דירוג
        averageRating: 1,
        totalRatings: 1,
        // נתוני מועדפים
        isStarred: 1,
        isFavourite: 1
      },
    },
  ];
}

// הבטחת חיבור למסד הנתונים בתחילת העבודה.
// במקרה תקלה בעת החיבור – רושם שגיאה ללוגים.
connect().catch(console.error);

// שליפת תחזית אחרונה לחוף ספציפי לפי מזהה חוף.
// מחזיר מסמך תחזית אחרון (או null אם אין) כאובייקט קל (lean).
async function getLatestForecast(beachId) {
  return SurfForecast.findOne({ 
    beachId,
    forecastDate: { $lte: new Date() }
  })
    .sort({ forecastDate: -1 })
    .lean();
}

// מיפוי מסמך חוף לאובייקט בסיסי לתצוגה.
// מחזיר מזהה חוף, שם, מיקום והאם קיימת מצלמה.
function mapBeachBasic(doc) {
  return {
    beachID: doc._id.toString(),
    name: doc.name,
    location: doc.location,
    image: doc.image,
    hasCamera: doc.hasCamera,
  };
}

// GET /api/beaches – רשימת חופים עם סינון ו-pagination
// הנתיב מחזיר רשימת חופים עם התחזית האחרונה, סינון לפי אזור, ו-pagination
// פרמטרים: region (North/Central/South), limit (מספר חופים), skip (דילוג)
router.get('/', async (req, res) => {
  try {
    // חילוץ פרמטרי pagination מהבקשה
    const limit = Math.min(parseInt(req.query.limit, 10) || 200, 500); // הגבלת מקסימום ל-500
    const skip = parseInt(req.query.skip, 10) || 0; // דילוג - ברירת מחדל 0
    const { region } = req.query; // אזור לסינון
    
    // בדיקת תקינות אזור אם סופק
    const validRegions = ['North', 'Central', 'South'];
    if (region && !validRegions.includes(region)) {
      const response = errorResponse(`Invalid region. Must be one of: ${validRegions.join(', ')}`, 'INVALID_REGION', 400);
      return res.status(response.status).json(response.body);
    }
    
    // בניית שאילתת סינון לפי אזור
    let matchQuery = {};
    if (region) {
      matchQuery.region = region;
    }
    
    // שליפת נתונים עם pagination וצירוף התחזית האחרונה
    const data = await Beach.aggregate([
      { $match: matchQuery }, // סינון לפי אזור
      { $sort: { name: 1 } }, // מיון לפי שם
      { $skip: skip }, // דילוג
      { $limit: limit }, // הגבלת מספר תוצאות
      ...buildBasePipeline({}).slice(1) // שימוש ב-pipeline הבסיסי (ללא match כי כבר יש לנו)
    ]);
    
    const response = successResponse({ 
      ok: true, 
      data, 
      count: data.length 
    });
    res.status(response.status);
    
    // הוספת headers למניעת caching לנתונים דינמיים
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    res.json(response.body);
  } catch (err) {
    console.error('GET /beaches error', err);
    const response = errorResponse(err.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// ---------------------------------------------------------
// GET /beaches/details – חופים עם התחזית האחרונה
// שליפת כל החופים ולאחר מכן איסוף התחזית האחרונה לכל חוף (מיון+קיבוץ).
// מחזיר מערך חופים עם נתוני תחזית אחרונה או null כאשר אין תחזית.
// ---------------------------------------------------------
router.get('/details', optionalAuth, async (req, res) => {
  try {
    const userId = req.user?.sub;
    console.log('🔍 GET /beaches/details - userId:', userId);
    console.log('🔍 req.user:', req.user);
    console.log('🔍 req.headers.authorization:', req.headers.authorization);
    
    const beaches = await Beach.aggregate(buildBasePipeline({}, userId));
    
    // דיבאג: בדיקת הערכים שחזרו
    if (beaches.length > 0) {
      console.log('🔍 דוגמה לחוף ראשון:', {
        name: beaches[0].name,
        isStarred: beaches[0].isStarred,
        isFavourite: beaches[0].isFavourite
      });
    }

    // אם המשתמש מחובר, נוסיף את הדירוג שלו לכל חוף
    if (req.user?.sub) {
      const BeachRating = require('../models/BeachRating');
      const userId = req.user.sub;
      
      // קבלת כל הדירוגים של המשתמש
      const userRatings = await BeachRating.find({ userId }).lean();
      const ratingMap = {};
      userRatings.forEach(rating => {
        ratingMap[rating.beachId.toString()] = rating.rating;
      });
      
      // הוספת userRating לכל חוף
      beaches.forEach(beach => {
        beach.userRating = ratingMap[beach.beachID] || null;
      });
    }

    // הוספת headers למניעת caching לנתונים דינמיים
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });

    res.json(beaches);
  } catch (err) {
    console.error('GET /beaches/details error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ---------------------------------------------------------
// GET /beaches/with-latest – חופים פעילים עם התחזית האחרונה
// שליפת חופים פעילים עם התחזית האחרונה מ-Open-Meteo
// מחזיר מערך חופים עם נתוני תחזית אחרונה בשדה latestForecast
// ---------------------------------------------------------
router.get("/with-latest", async (req, res) => {
  try {
    // גישה פשוטה: קודם שלוף חופים, אחר כך מצא תחזיות
    const beaches = await Beach.find({}).lean();
    
    const result = [];
    for (const beach of beaches) {
      // מצא תחזית אחרונה לכל חוף (לא עתידית)
      const latestForecast = await SurfForecast.findOne({
        beachId: beach._id,
        source: 'open-meteo',
        forecastDate: { $lte: new Date() }
      })
      .sort({ forecastDate: -1 })
      .select('waveHeight windSpeed temperature wavePeriodSec forecastDate')
      .lean();
      
      result.push({
        _id: beach._id,
        name: beach.name,
        region: beach.region,
        image: beach.image,
        location: beach.location,
        starsCount: beach.starsCount || 0, // הוספת כוכבים
        latestForecast: latestForecast || null
      });
    }
    
    // הוספת headers למניעת caching לנתונים דינמיים
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    res.json({ ok: true, data: result });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// GET /api/beaches/:id – חוף יחיד עם תחזית אחרונה
// הנתיב מחזיר חוף ספציפי לפי מזהה עם התחזית האחרונה שלו
// דורש מזהה חוף תקין ב-URL
router.get('/:id', async (req, res) => {
  try {
    // חילוץ מזהה החוף מהפרמטרים
    const id = req.params.id;
    
    // בדיקת תקינות מזהה ObjectId
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid beach id' });
    }

    // שליפת החוף עם התחזית האחרונה באמצעות אגריגציה
    const result = await Beach.aggregate(buildBasePipeline({ _id: new ObjectId(id) }));
    
    // בדיקה אם החוף נמצא
    if (result.length === 0) {
      return res.status(404).json({ message: 'Beach not found' });
    }
    
    // החזרת החוף הראשון (אמור להיות יחיד)
    res.json(result[0]);
  } catch (err) {
    // טיפול בשגיאות
    console.error('GET /beaches/:id error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// -----------------------------------------------------------------
// GET /beaches/:id/details – צפייה במצב החוף המלא
// מחזיר אובייקט חוף עם latestForecast, upcomingForecasts (24h), liveCam, ו-reportsCountLast12h
// -----------------------------------------------------------------
router.get('/:id/details', optionalAuth, async (req, res) => {
  try {
    const { connect } = require('../db');
    const LiveCam = require('../models/LiveCam');
    const UserReport = require('../models/UserReport');
    const userId = req.user?.sub;
    
    // וידוא תקינות מזהה החוף
    if (!isValidObjectId(req.params.id)) {
      const response = errorResponse('Invalid beach ID', 'INVALID_INPUT', 400);
      return res.status(response.status).json(response.body);
    }

    const beach = await Beach.findById(req.params.id).lean();
    if (!beach) {
      const response = errorResponse('Beach not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    // התחזית האחרונה (latestForecast)
    const latest = await getLatestForecast(beach._id);
    const latestForecast = latest ? {
      waveHeight: latest.waveHeight,
      windSpeed: latest.windSpeed,
      temperature: latest.temperature,
      wavePeriodSec: latest.wavePeriodSec,
      forecastDate: latest.forecastDate
    } : null;

    // תחזיות ל-24 שעות קדימה (upcomingForecasts)
    const next24h = await SurfForecast.find({
      beachId: beach._id,
      forecastDate: { $gte: new Date() },
    })
      .sort({ forecastDate: 1 })
      .limit(24)
      .lean();

    const upcomingForecasts = next24h.map((f) => ({
      waveHeight: f.waveHeight,
      windSpeed: f.windSpeed,
      temperature: f.temperature,
      wavePeriodSec: f.wavePeriodSec,
      forecastDate: f.forecastDate,
      hourBlockStart: f.hourBlockStart
    }));

    // מצלמה חיה (liveCam) - אם קיימת
    const liveCam = await LiveCam.findOne({ beachId: beach._id, active: true }).lean();
    const liveCamData = liveCam ? {
      isActive: true,
      streamUrl: liveCam.url
    } : null;

    // ספירת דיווחים ב-6 שעות האחרונות (reportsCountLast12h)
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    const reportsCountLast12h = await UserReport.countDocuments({
      beachId: beach._id,
      createdAt: { $gte: sixHoursAgo }
    });

    // נתוני דירוג
    const BeachRating = require('../models/BeachRating');
    const ratings = await BeachRating.find({ beachId: beach._id });
    const averageRating = ratings.length > 0 
      ? Math.round((ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length) * 100) / 100
      : 0;
    const totalRatings = ratings.length;

    // דירוג המשתמש אם מחובר
    let userRating = null;
    let isStarred = false;
    let isFavourite = false;
    if (req.user?.sub) {
      const userRatingDoc = await BeachRating.findOne({ 
        beachId: beach._id, 
        userId: req.user.sub 
      });
      userRating = userRatingDoc?.rating || null;
      
      // בדיקה אם החוף במועדפים
      const BeachStar = require('../models/BeachStar');
      const userStar = await BeachStar.findOne({ 
        beachId: beach._id, 
        userId: req.user.sub 
      });
      isStarred = !!userStar;
      isFavourite = !!userStar;
    }

    const responseData = {
      ...mapBeachBasic(beach),
      latestForecast,
      upcomingForecasts,
      liveCam: liveCamData,
      reportsCountLast12h,
      averageRating,
      totalRatings,
      userRating,
      isStarred,
      isFavourite
    };

    const response = successResponse(responseData);
    res.status(response.status);
    
    // הוספת headers למניעת caching לנתונים דינמיים
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    res.json(response.body);
  } catch (err) {
    console.error('GET /beaches/:id/details error', err);
    const response = errorResponse(err.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// --------------------------------------------------
// POST /beaches – יצירת חוף חדש (דורש התחברות)
// קורא נתוני חוף מהגוף, מאמת שחובה שם, יוצר מסמך ומחזירו בפורמט בסיסי.
// מחזיר 201 עם פרטי החוף החדש או שגיאה מתאימה במקרה כשל.
// --------------------------------------------------
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, location, hasCamera } = req.body;
    if (!name) return res.status(400).json({ message: 'name is required' });
    const beach = await Beach.create({ name, location, hasCamera });
    res.status(201).json(mapBeachBasic(beach));
  } catch (err) {
    console.error('POST /beaches error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// --------------------------------------------------
// PUT /beaches/:id – עדכון חוף קיים (דורש התחברות)
// מעדכן שם/מיקום/מצלמה לפי מזהה חוף ומחזיר את המסמך המעודכן בפורמט בסיסי.
// מחזיר 200 עם החוף המעודכן או 404 אם לא נמצא.
// --------------------------------------------------
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, location, hasCamera } = req.body;
    const beach = await Beach.findByIdAndUpdate(
      req.params.id,
      { name, location, hasCamera },
      { new: true }
    );
    if (!beach) return res.status(404).json({ message: 'Beach not found' });
    res.json(mapBeachBasic(beach));
  } catch (err) {
    console.error('PUT /beaches/:id error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// --------------------------------------------------
// DELETE /beaches/:id – מחיקת חוף ותחזיותיו (דורש התחברות)
// מוחק חוף לפי מזהה, ולאחר מכן מוחק את כל התחזיות השייכות לו (Best-effort).
// מחזיר אובייקט { ok: true } או 404 אם החוף לא נמצא.
// --------------------------------------------------
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const beach = await Beach.findByIdAndDelete(req.params.id);
    if (!beach) return res.status(404).json({ message: 'Beach not found' });
    await SurfForecast.deleteMany({ beachId: beach._id }).catch(() => {});
    res.json({ ok: true });
  } catch (err) {
    console.error('DELETE /beaches/:id error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/beaches/nearby – מציאת חופים קרובים לקואורדינטות
// הנתיב מחפש חופים ברדיוס מסוים מקואורדינטות GPS נתונות
// פרמטרים: lat (קו רוחב), lng (קו אורך), radius (רדיוס בק"מ)
// דורש אימות - רק משתמשים מחוברים יכולים לחפש חופים קרובים
router.get('/nearby', authenticateToken, async (req, res) => {
  try {
    // חילוץ פרמטרי הקואורדינטות מהבקשה
    const { lat, lng, radius } = req.query;

    // בדיקת תקינות - וידוא שקואורדינטות נשלחו
    if (!lat || !lng) {
      const response = errorResponse('lat and lng parameters are required', 'MISSING_COORDINATES', 400);
      return res.status(response.status).json(response.body);
    }

    // המרת הפרמטרים למספרים
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const radiusKm = radius ? parseFloat(radius) : 5; // ברירת מחדל: 5 ק"מ

    // בדיקת תקינות קו רוחב (-90 עד 90)
    if (isNaN(latitude) || latitude < -90 || latitude > 90) {
      const response = errorResponse('Invalid latitude: must be between -90 and 90', 'INVALID_LATITUDE', 400);
      return res.status(response.status).json(response.body);
    }

    // בדיקת תקינות קו אורך (-180 עד 180)
    if (isNaN(longitude) || longitude < -180 || longitude > 180) {
      const response = errorResponse('Invalid longitude: must be between -180 and 180', 'INVALID_LONGITUDE', 400);
      return res.status(response.status).json(response.body);
    }

    // בדיקת תקינות רדיוס (0.5 עד 50 ק"מ)
    if (isNaN(radiusKm) || radiusKm < 0.5 || radiusKm > 50) {
      const response = errorResponse('Invalid radius: must be between 0.5 and 50 km', 'INVALID_RADIUS', 400);
      return res.status(response.status).json(response.body);
    }

    console.log(`🔍 Searching beaches near (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) within ${radiusKm}km`);

    // $geoNear aggregation לחיפוש חופים קרובים
    const nearbyBeaches = await Beach.aggregate([
      {
        $geoNear: {
          near: {
            type: "Point",
            coordinates: [longitude, latitude] // GeoJSON format: [lng, lat]
          },
          distanceField: "distanceMeters",
          maxDistance: radiusKm * 1000, // המרה למטרים
          spherical: true,
          distanceMultiplier: 1 // תוצאה במטרים
        }
      },
      {
        $project: {
          _id: 1,
          name: 1,
          region: 1,
          image: 1,
          distanceMeters: { $round: "$distanceMeters" }, // עיגול למספר שלם
          distanceKm: { $round: [{ $divide: ["$distanceMeters", 1000] }, 2] } // עיגול ל-2 מקומות עשרוניים
        }
      },
      {
        $sort: { distanceMeters: 1 } // מיון לפי מרחק
      },
      {
        $limit: 20 // הגבלה ל-20 חופים הקרובים ביותר
      }
    ]);

    console.log(`🏖️ Found ${nearbyBeaches.length} beaches within ${radiusKm}km`);

    // לוג של התוצאות הקרובות ביותר (לדיבוג)
    if (nearbyBeaches.length > 0) {
      const closest = nearbyBeaches[0];
      console.log(`   Closest: ${closest.name} at ${closest.distanceKm}km`);
    }

    const response = successResponse({
      beaches: nearbyBeaches,
      searchCriteria: {
        latitude,
        longitude,
        radiusKm,
        maxResults: 20
      },
      count: nearbyBeaches.length
    });

    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('Error finding nearby beaches:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// GET /api/beach-cams - רשימת כל החופים עם מצלמות
router.get('/beach-cams', async (req, res) => {
  try {
    const LiveCam = require('../models/LiveCam');
    
    const cameras = await LiveCam.aggregate([
      { $match: { active: true } },
      { $lookup: { from: "Beaches", localField: "beachId", foreignField: "_id", as: "beach" } },
      { $unwind: "$beach" },
      { $project: { _id: 0, name: "$beach.name", slug: "$beach.slug", url: "$url" } },
      { $sort: { name: 1 } }
    ]);
    
    res.json({ ok: true, data: cameras });
  } catch (error) {
    console.error('GET /beach-cams error:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

// GET /api/beaches/:slug/cam - מצלמה לחוף ספציפי לפי slug
router.get('/:slug/cam', async (req, res) => {
  try {
    const LiveCam = require('../models/LiveCam');
    const { slug } = req.params;
    
    const beach = await Beach.findOne({ slug }, { _id: 1, name: 1, slug: 1 });
    const cam = beach && await LiveCam.findOne({ beachId: beach._id, active: true }, { _id: 0, url: 1 });
    
    res.json({ 
      name: beach?.name, 
      slug: beach?.slug, 
      url: cam?.url || null, 
      hasLiveCam: !!cam 
    });
  } catch (error) {
    console.error('GET /beaches/:slug/cam error:', error);
    res.status(500).json({ ok: false, error: error.message });
  }
});

module.exports = router;

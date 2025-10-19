const express = require('express');
const router = express.Router();
const BeachStar = require('../models/BeachStar');
const Favourite = require('../models/Favourite');
const Beach = require('../models/Beach');
const BeachRating = require('../models/BeachRating');
const { authenticateToken } = require('../authMiddleware');
const { isValidObjectId, successResponse, errorResponse } = require('../utils/validation');
const { updateBeachRating } = require('../utils/ratingUtils');

// POST /api/stars - toggle כוכב (כוכב + מועדפים + דירוג)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { beachId, rating } = req.body;
    const userId = req.user.sub;

    // ולידציה
    if (!beachId) {
      const response = errorResponse('beachId is required');
      return res.status(response.status).json(response.body);
    }
    if (!isValidObjectId(beachId)) {
      const response = errorResponse('Invalid beachId format');
      return res.status(response.status).json(response.body);
    }
    if (rating && (rating < 1 || rating > 5)) {
      const response = errorResponse('Rating must be between 1 and 5');
      return res.status(response.status).json(response.body);
    }

    // בדיקה שהחוף קיים
    const beach = await Beach.findById(beachId);
    if (!beach) {
      const response = errorResponse('Beach not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    // בדיקה אם כבר יש כוכב
    const existingStar = await BeachStar.findOne({ userId, beachId });
    const existingFavourite = await Favourite.findOne({ userId, beachId });
    const existingRating = await BeachRating.findOne({ userId, beachId });

    let isStarred = false;
    let message = '';

    if (existingStar) {
      // ביטול כוכב - מוחקים מכל המקומות
      await BeachStar.deleteOne({ _id: existingStar._id });
      await Favourite.deleteOne({ userId, beachId });
      if (existingRating) {
        await BeachRating.deleteOne({ _id: existingRating._id });
      }
      await Beach.findByIdAndUpdate(beachId, { $inc: { starsCount: -1 } });
      message = 'Star, favourite and rating removed successfully';
      isStarred = false;
    } else {
      // הוספת כוכב - מוסיפים לכל המקומות
      const star = new BeachStar({ userId, beachId });
      await star.save();

      await Favourite.findOneAndUpdate(
        { userId, beachId },
        { userId, beachId },
        { upsert: true }
      );

      // הוספת דירוג אם סופק
      if (rating) {
        await BeachRating.findOneAndUpdate(
          { beachId, userId },
          { beachId, userId, rating },
          { upsert: true, new: true }
        );
      }

      await Beach.findByIdAndUpdate(beachId, { $inc: { starsCount: 1 } });
      message = 'Star, favourite and rating added successfully';
      isStarred = true;
    }

    // עדכון ממוצע הדירוגים
    const updatedStats = await updateBeachRating(beachId);

    // קבלת מספר הכוכבים המעודכן
    const updatedBeach = await Beach.findById(beachId).select('starsCount');

    const response = successResponse({
      beachId,
      isStarred,
      starsCount: updatedBeach.starsCount,
      isFavourite: isStarred,
      averageRating: updatedStats.averageRating,
      totalRatings: updatedStats.totalRatings,
      userRating: rating || null,
      message
    });
    res.status(response.status).json(response.body);

  } catch (error) {
    console.error('Star toggle error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// GET /api/stars/status?beachId= - בדיקה אם המשתמש נתן כוכב
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const { beachId } = req.query;
    const userId = req.user.sub;

    if (!beachId) {
      const response = errorResponse('beachId parameter is required');
      return res.status(response.status).json(response.body);
    }
    if (!isValidObjectId(beachId)) {
      const response = errorResponse('Invalid beachId format');
      return res.status(response.status).json(response.body);
    }

    const star = await BeachStar.findOne({ userId, beachId });
    const beach = await Beach.findById(beachId).select('starsCount name');

    if (!beach) {
      const response = errorResponse('Beach not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    const isStarred = !!star;

    const response = successResponse({
      beachId,
      beachName: beach.name,
      isStarred,
      isFavourite: isStarred, // זהה לכוכב
      starsCount: beach.starsCount
    });
    res.status(response.status).json(response.body);

  } catch (error) {
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// GET /api/stars/count?beachId= - קבלת מספר כוכבים (ציבורי)
router.get('/count', async (req, res) => {
  try {
    const { beachId } = req.query;

    if (!beachId) {
      const response = errorResponse('beachId parameter is required');
      return res.status(response.status).json(response.body);
    }
    if (!isValidObjectId(beachId)) {
      const response = errorResponse('Invalid beachId format');
      return res.status(response.status).json(response.body);
    }

    const beach = await Beach.findById(beachId).select('starsCount name');
    if (!beach) {
      const response = errorResponse('Beach not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    const response = successResponse({
      beachId,
      beachName: beach.name,
      starsCount: beach.starsCount
    });
    res.status(response.status).json(response.body);

  } catch (error) {
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

module.exports = router;

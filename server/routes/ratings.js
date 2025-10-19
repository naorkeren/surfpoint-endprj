// server/routes/ratings.js
const express = require('express');
const router = express.Router();
const BeachRating = require('../models/BeachRating');
const Beach = require('../models/Beach');
const { authenticateToken } = require('../authMiddleware');
const { isValidObjectId, successResponse, errorResponse } = require('../utils/validation');
const { updateBeachRating } = require('../utils/ratingUtils');

// POST /api/beaches/:id/rate - דירוג חוף
router.post('/beaches/:id/rate', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, review } = req.body;
    const userId = req.user.sub;

    // ולידציה
    if (!isValidObjectId(id)) {
      return res.status(400).json(errorResponse('Invalid beach ID'));
    }

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json(errorResponse('Rating must be between 1 and 5'));
    }

    // בדיקה שהחוף קיים
    const beach = await Beach.findById(id);
    if (!beach) {
      return res.status(404).json(errorResponse('Beach not found'));
    }

    // יצירה או עדכון דירוג
    const beachRating = await BeachRating.findOneAndUpdate(
      { beachId: id, userId },
      { beachId: id, userId, rating, review },
      { upsert: true, new: true }
    );

    // עדכון ממוצע החוף
    const updatedStats = await updateBeachRating(id);

    res.status(201).json(successResponse({
      rating: beachRating.rating,
      review: beachRating.review,
      averageRating: updatedStats.averageRating,
      totalRatings: updatedStats.totalRatings
    }));

  } catch (error) {
    console.error('Rating error:', error);
    res.status(500).json(errorResponse(error.message));
  }
});

// DELETE /api/beaches/:id/rate - מחיקת דירוג
router.delete('/beaches/:id/rate', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.sub;

    if (!isValidObjectId(id)) {
      return res.status(400).json(errorResponse('Invalid beach ID'));
    }

    const deletedRating = await BeachRating.findOneAndDelete({ beachId: id, userId });
    if (!deletedRating) {
      return res.status(404).json(errorResponse('Rating not found'));
    }

    // עדכון ממוצע החוף
    const updatedStats = await updateBeachRating(id);

    res.json(successResponse({
      averageRating: updatedStats.averageRating,
      totalRatings: updatedStats.totalRatings
    }));

  } catch (error) {
    console.error('Delete rating error:', error);
    res.status(500).json(errorResponse(error.message));
  }
});

module.exports = router;

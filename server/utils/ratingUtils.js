// server/utils/ratingUtils.js
const Beach = require('../models/Beach');
const BeachRating = require('../models/BeachRating');

async function updateBeachRating(beachId) {
  try {
    const ratings = await BeachRating.find({ beachId });
    
    if (ratings.length === 0) {
      await Beach.findByIdAndUpdate(beachId, {
        averageRating: 0.00,
        totalRatings: 0,
        lastRatingUpdate: new Date()
      });
      return { averageRating: 0.00, totalRatings: 0 };
    }

    const totalRating = ratings.reduce((sum, rating) => sum + rating.rating, 0);
    const averageRating = Math.round((totalRating / ratings.length) * 100) / 100;

    await Beach.findByIdAndUpdate(beachId, {
      averageRating,
      totalRatings: ratings.length,
      lastRatingUpdate: new Date()
    });

    return { averageRating, totalRatings: ratings.length };
  } catch (error) {
    console.error('Error updating beach rating:', error);
    throw error;
  }
}

module.exports = { updateBeachRating };

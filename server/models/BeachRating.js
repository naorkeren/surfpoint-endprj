// server/models/BeachRating.js
const { mongoose } = require('../db');

const beachRatingSchema = new mongoose.Schema({
  beachId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Beach',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    validate: {
      validator: Number.isInteger,
      message: 'Rating must be an integer between 1 and 5'
    }
  },
  review: {
    type: String,
    maxlength: 500,
    trim: true
  }
}, {
  timestamps: true,
  collection: 'BeachRatings'
});

// אינדקס מורכב למניעת דירוגים כפולים
beachRatingSchema.index({ beachId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('BeachRating', beachRatingSchema);

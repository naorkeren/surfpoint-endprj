
'use strict';

// MongoDB connection helper using Mongoose
const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/SurfingPointDB';

/**
 * Connects to MongoDB using the URI from environment variables.
 * Exports the same mongoose instance so models can reuse it.
 */
async function connect() {
  if (mongoose.connection.readyState === 1) {
    // Already connected
    return mongoose;
  }

  try {
    await mongoose.connect(MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected');
    return mongoose;
  } catch (err) {
    console.error('MongoDB connection error:', err);
    throw err;
  }
}

module.exports = { mongoose, connect };

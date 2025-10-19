// server/server.js
'use strict';

const express = require('express');
const cors = require('cors');
require('dotenv').config();
// Fallback for JWT_SECRET if dotenv doesn't load it
process.env.JWT_SECRET = process.env.JWT_SECRET || 'my-super-secret-jwt-key-12345-surfpoint-2024';
const { connect, mongoose } = require('./db');
const util = require('util');

const app = express();

// Routers
const authRouter = require('./routes/auth');
const beachesRouter = require('./routes/beaches');
const forecastsRouter = require('./routes/forecasts');
const livecamsRouter = require('./routes/livecams');
const mapsRouter = require('./routes/maps');
const notificationsRouter = require('./routes/notifications');
const reportsRouter = require('./routes/reports');
const subscriptionsRouter = require('./routes/subscriptions');
const favouritesRouter = require('./routes/favourites');
const starsRouter = require('./routes/stars');
const usersRouter = require('./routes/users');
const tempAdminRouter = require('./routes/temp-admin');
const proximityRouter = require('./routes/proximity');
const adminForecastsRouter = require('./routes/admin-forecasts');
const adminRouter = require('./routes/admin');
const jobsRouter = require('./routes/jobs');
const ratingsRoutes = require('./routes/ratings');
const adminDashboardRouter = require('./routes/admin-dashboard');

// Middleware שמפרק JSON מה־body של בקשות (POST/PUT).
app.use(express.json());

// לאפשר גישה מהפרונט (Vite בד"כ 5173) אבטחה
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Allow localhost on any port
    if (origin.match(/^http:\/\/localhost:\d+$/)) {
      return callback(null, true);
    }
    
    // Allow 127.0.0.1 on any port
    if (origin.match(/^http:\/\/127\.0\.0\.1:\d+$/)) {
      return callback(null, true);
    }
    
    // In production, you might want to restrict this to your actual domain
    // For now, allow all origins in development
    callback(null, true);
  },
  credentials: true,
}));

// בדיקת חיים בסיסית
app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'SurfingPoint Node Server' });
});

// בדיקת חיבור ל־Mongo
app.get('/health/db', async (_req, res) => {
  try {
    await connect();
    const status = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.json({ ok: true, db: status });
  } catch (err) {
    console.error('Mongo health error:\n', util.inspect(err, { depth: 10, colors: true }));
    res.status(500).json({ ok: false, message: err.message });
  }
});

// בדיקת בריאות מערכת ה-jobs
app.get('/health/jobs', async (_req, res) => {
  try {
    // נחזיר בסיסי כי ה-jobs worker רץ בתהליך נפרד
    res.json({ 
      ok: true, 
      message: 'Jobs worker runs in separate process - check PM2 status',
      api_status: 'healthy'
    });
  } catch (err) {
    console.error('Jobs health error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// שורש ה־API
app.use('/api/auth', authRouter);
app.use('/api/beaches', beachesRouter);
app.use('/api/forecasts', forecastsRouter);
app.use('/api/livecams', livecamsRouter);
app.use('/api/maps', mapsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/subscriptions', subscriptionsRouter);
app.use('/api/favourites', favouritesRouter);
app.use('/api/stars', starsRouter);
app.use('/api/users', usersRouter);
app.use('/api/temp', tempAdminRouter);
app.use('/api/proximity', proximityRouter);
app.use('/api/admin/forecasts', adminForecastsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api', ratingsRoutes);
app.use('/api/admin/dashboard', adminDashboardRouter);

// Route ידני מהיר לingest (ללא authentication)
app.post('/api/ingest-now', async (req, res) => {
  try {
    console.log('🚀 Manual ingest triggered');
    
    // קריאה ישירה ל-forecastProcessor
    const forecastProcessor = require('./services/forecastProcessor');
    const result = await forecastProcessor.processAllBeaches();
    
    res.json({
      ok: true,
      message: 'Ingest completed successfully',
      result
    });

  } catch (error) {
    console.error('POST /ingest-now error:', error);
    res.status(500).json({
      ok: false,
      error: error.message
    });
  }
});

// Route זה הועבר ל-admin.js עם authentication

app.get('/api', (req, res) => {
  res.json({ message: 'API root is alive' });
});

// Global error handler (לפני app.listen)
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  
  // אם התגובה כבר נשלחה
  if (res.headersSent) {
    return next(err);
  }
  
  const statusCode = err.statusCode || err.status || 500;
  const errorResponse = {
    ok: false,
    error: {
      code: err.code || 'SERVER_ERROR',
      message: err.message || 'Internal server error'
    }
  };
  
  res.status(statusCode).json(errorResponse);
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    ok: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found'
    }
  });
});

//הפעלת השרת
// התחברות למונגו ואז המתנה לשרת
connect()
  .then(() => {
    const PORT = process.env.PORT || 5500;
    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
      console.log('📋 API Server started - Background jobs run in separate worker process');
      console.log('💡 Use PM2 to start both API and Jobs workers');
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB, server not started', err);
    process.exit(1);
  });

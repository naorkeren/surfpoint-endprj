const express = require('express');
const router = express.Router();
const { authenticateToken, requireAdmin } = require('../authMiddleware');
const User = require('../models/User');
const Beach = require('../models/Beach');
const UserReport = require('../models/UserReport');
const BeachStar = require('../models/BeachStar');
const Notification = require('../models/Notification');
const { successResponse, errorResponse } = require('../utils/validation');

// 🔒 כל הנתיבים דורשים אימות Admin
router.use(authenticateToken);
router.use(requireAdmin);

// ============================================
// GET /api/admin/dashboard/stats
// קבלת סטטיסטיקות כלליות למערכת
// ============================================
router.get('/stats', async (req, res) => {
  try {
    // ספירות בסיסיות
    const totalUsers = await User.countDocuments();
    const totalBeaches = await Beach.countDocuments();
    const totalReports = await UserReport.countDocuments();
    
    // משתמשים פעילים (שהתחברו ב-30 ימים אחרונים)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const activeUsers = await User.countDocuments({
      updatedAt: { $gte: thirtyDaysAgo }
    });
    
    // דיווחים אחרונים (24 שעות)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentReports = await UserReport.countDocuments({
      createdAt: { $gte: oneDayAgo }
    });
    
    // התראות שנשלחו השבוע
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weeklyNotifications = await Notification.countDocuments({
      dateSent: { $gte: oneWeekAgo }
    });

    // חופים פופולריים (top 5 לפי כוכבים)
    const popularBeaches = await Beach.find()
      .sort({ starsCount: -1 })
      .limit(5)
      .select('name starsCount averageRating totalRatings region');

    const stats = {
      users: {
        total: totalUsers,
        active: activeUsers,
        admins: await User.countDocuments({ role: 'Admin' })
      },
      beaches: {
        total: totalBeaches,
        withCamera: await Beach.countDocuments({ hasCamera: true })
      },
      reports: {
        total: totalReports,
        last24h: recentReports
      },
      notifications: {
        lastWeek: weeklyNotifications
      },
      popularBeaches
    };

    const response = successResponse(stats);
    res.status(response.status).json(response.body);
  } catch (error) {
    console.error('Admin stats error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// ============================================
// GET /api/admin/dashboard/users
// קבלת רשימת משתמשים עם pagination
// ============================================
router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';

    // בניית שאילתת חיפוש
    let query = {};
    if (search) {
      query = {
        $or: [
          { email: { $regex: search, $options: 'i' } },
          { fullName: { $regex: search, $options: 'i' } }
        ]
      };
    }

    const users = await User.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await User.countDocuments(query);

    const response = successResponse({
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
    res.status(response.status).json(response.body);
  } catch (error) {
    console.error('Admin users list error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// ============================================
// DELETE /api/admin/dashboard/users/:id
// מחיקת משתמש (לא ניתן למחוק את עצמך)
// ============================================
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user.sub;

    // בדיקה שלא מוחקים את עצמך
    if (id === adminId) {
      const response = errorResponse('Cannot delete your own account', 'FORBIDDEN', 403);
      return res.status(response.status).json(response.body);
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      const response = errorResponse('User not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    // ניקוי נתונים קשורים
    await BeachStar.deleteMany({ userId: id });
    await UserReport.deleteMany({ userId: id });
    await Notification.deleteMany({ userId: id });

    console.log(`🗑️ User deleted by admin: ${user.email}`);
    res.status(204).send();
  } catch (error) {
    console.error('Admin delete user error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// ============================================
// PUT /api/admin/dashboard/users/:id/role
// שינוי role של משתמש
// ============================================
router.put('/users/:id/role', async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['User', 'Admin'].includes(role)) {
      const response = errorResponse('Invalid role. Must be User or Admin', 'VALIDATION_ERROR', 400);
      return res.status(response.status).json(response.body);
    }

    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      const response = errorResponse('User not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    console.log(`👤 User role updated: ${user.email} -> ${role}`);
    const response = successResponse(user);
    res.status(response.status).json(response.body);
  } catch (error) {
    console.error('Admin update user role error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// ============================================
// GET /api/admin/dashboard/beaches
// קבלת רשימת חופים למסך ניהול
// ============================================
router.get('/beaches', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';

    let query = {};
    if (search) {
      query = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { region: { $regex: search, $options: 'i' } }
        ]
      };
    }

    const beaches = await Beach.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Beach.countDocuments(query);

    const response = successResponse({
      beaches,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
    res.status(response.status).json(response.body);
  } catch (error) {
    console.error('Admin beaches list error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// ============================================
// GET /api/admin/dashboard/reports
// קבלת דיווחים אחרונים למסך ניהול
// ============================================
router.get('/reports', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;

    const reports = await UserReport.find()
      .populate('userId', 'email fullName')
      .populate('beachId', 'name region')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const response = successResponse(reports);
    res.status(response.status).json(response.body);
  } catch (error) {
    console.error('Admin reports error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// ============================================
// DELETE /api/admin/dashboard/reports/:id
// מחיקת דיווח
// ============================================
router.delete('/reports/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const report = await UserReport.findByIdAndDelete(id);
    if (!report) {
      const response = errorResponse('Report not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }

    console.log(`🗑️ Report deleted by admin: ${id}`);
    res.status(204).send();
  } catch (error) {
    console.error('Admin delete report error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

module.exports = router;


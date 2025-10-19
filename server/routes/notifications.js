const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { authenticateToken, requireAdmin } = require('../authMiddleware');
const mongoose = require('mongoose');

// GET /api/notifications?limit=&cursor=&isRead= – למשתמש המחובר בלבד
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 20, cursor, isRead } = req.query;
    
    let query = { userId };
    
    // סינון לפי סטטוס קריאה
    if (isRead !== undefined) {
      query.isRead = isRead === 'true';
    }
    
    // Cursor pagination - אם יש cursor, נחפש רק הודעות ישנות יותר
    if (cursor) {
      try {
        const cursorDate = new Date(cursor);
        query.dateSent = { $lt: cursorDate };
      } catch (cursorError) {
        return res.status(400).json({ ok: false, error: 'Invalid cursor format' });
      }
    }
    
    const notifications = await Notification.find(query)
      .populate('beachId', 'name location')
      .sort({ dateSent: -1 })
      .limit(parseInt(limit) + 1); // +1 כדי לבדוק אם יש עוד
    
    // ספירת הודעות לא נקראות
    const unreadCount = await Notification.countDocuments({
      userId,
      isRead: false
    });
    
    // קביעת nextCursor
    let nextCursor = null;
    let items = notifications;
    
    if (notifications.length > parseInt(limit)) {
      items = notifications.slice(0, parseInt(limit));
      const lastItem = items[items.length - 1];
      nextCursor = lastItem.dateSent.toISOString();
    }
    
    res.json({ 
      ok: true, 
      data: {
        items,
        unreadCount,
        nextCursor
      }
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// POST /api/notifications – Admin/Job בלבד
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId, beachId, message, type = 'general', meta } = req.body;
    
    if (!userId || !message) {
      return res.status(400).json({ ok: false, error: 'userId and message are required' });
    }
    
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ ok: false, error: 'Invalid userId format' });
    }
    
    if (beachId && !mongoose.Types.ObjectId.isValid(beachId)) {
      return res.status(400).json({ ok: false, error: 'Invalid beachId format' });
    }
    
    const notification = new Notification({
      userId,
      beachId,
      message,
      type,
      meta,
      dateSent: new Date()
    });
    
    await notification.save();
    await notification.populate('beachId', 'name location');
    
    res.status(201).json({ ok: true, data: notification });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ ok: false, error: error.message });
    }
    if (error.code === 11000) {
      return res.status(409).json({ ok: false, error: 'Duplicate notification for this time bucket' });
    }
    res.status(500).json({ ok: false, error: error.message });
  }
});

// GET /api/notifications/unread-count – ספירת הודעות לא נקראות
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const unreadCount = await Notification.countDocuments({
      userId,
      isRead: false
    });
    
    res.json({ ok: true, data: { unreadCount } });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// PUT /api/notifications/:id/read – בעלים בלבד
router.put('/:id/read', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid notification ID format' });
    }
    
    const notification = await Notification.findOne({ _id: id, userId });
    
    if (!notification) {
      return res.status(404).json({ ok: false, error: 'Notification not found or access denied' });
    }
    
    notification.isRead = true;
    await notification.save();
    
    res.json({ ok: true, data: notification });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// PUT /api/notifications/mark-all-read – סימון כל ההודעות כנקראות
router.put('/mark-all-read', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await Notification.updateMany(
      { userId, isRead: false },
      { isRead: true }
    );
    
    res.json({ 
      ok: true, 
      data: { 
        message: 'All notifications marked as read',
        modifiedCount: result.modifiedCount 
      } 
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// DELETE /api/notifications/:id – בעלים או Admin
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const isAdmin = req.user.isAdmin;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid notification ID format' });
    }
    
    let query = { _id: id };
    
    // אם לא אדמין, צריך לוודא שזה השייך למשתמש
    if (!isAdmin) {
      query.userId = userId;
    }
    
    const notification = await Notification.findOneAndDelete(query);
    
    if (!notification) {
      return res.status(404).json({ ok: false, error: 'Notification not found or access denied' });
    }
    
    res.json({ ok: true, data: { message: 'Notification deleted successfully', id } });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

module.exports = router;

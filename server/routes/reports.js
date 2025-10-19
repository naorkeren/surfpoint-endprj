const express = require('express');
const router = express.Router();
const UserReport = require('../models/UserReport');
const { authenticateToken, requireAdmin } = require('../authMiddleware');
const mongoose = require('mongoose');

// GET /api/reports?beachId= (פומבי)
router.get('/', async (req, res) => {
  try {
    const { beachId, limit = 50 } = req.query;
    
    let query = {};
    
    if (beachId) {
      if (!mongoose.Types.ObjectId.isValid(beachId)) {
        return res.status(400).json({ ok: false, error: 'Invalid beachId format' });
      }
      query.beachId = beachId;
    }
    
    const reports = await UserReport.find(query)
      .populate('beachId', 'name location')
      .populate('userId', 'username email')
      .sort({ reportDate: -1 })
      .limit(parseInt(limit));
    
    res.json({ ok: true, data: reports });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// POST /api/reports – משתמש מחובר
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { beachId, reportText, mediaUrl, reportType = 'General' } = req.body;
    const userId = req.user.id;
    
    if (!beachId || !reportText) {
      return res.status(400).json({ ok: false, error: 'beachId and reportText are required' });
    }
    
    if (!mongoose.Types.ObjectId.isValid(beachId)) {
      return res.status(400).json({ ok: false, error: 'Invalid beachId format' });
    }
    
    const report = new UserReport({
      userId,
      beachId,
      reportText,
      mediaUrl,
      reportType,
      reportDate: new Date()
    });
    
    await report.save();
    await report.populate([
      { path: 'beachId', select: 'name location' },
      { path: 'userId', select: 'username email' }
    ]);
    
    res.status(201).json({ ok: true, data: report });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ ok: false, error: error.message });
    }
    res.status(500).json({ ok: false, error: error.message });
  }
});

// PUT /api/reports/:id – בעל הדיווח או Admin
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const isAdmin = req.user.isAdmin;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid report ID format' });
    }
    
    // מציאת הדיווח תחילה
    const existingReport = await UserReport.findById(id);
    
    if (!existingReport) {
      return res.status(404).json({ ok: false, error: 'Report not found' });
    }
    
    // בדיקת הרשאות - רק בעל הדיווח או אדמין יכולים לעדכן
    if (!isAdmin && existingReport.userId.toString() !== userId) {
      return res.status(403).json({ ok: false, error: 'Access denied. You can only edit your own reports' });
    }
    
    const report = await UserReport.findByIdAndUpdate(id, req.body, { 
      new: true, 
      runValidators: true 
    }).populate([
      { path: 'beachId', select: 'name location' },
      { path: 'userId', select: 'username email' }
    ]);
    
    res.json({ ok: true, data: report });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ ok: false, error: error.message });
    }
    res.status(500).json({ ok: false, error: error.message });
  }
});

// DELETE /api/reports/:id – בעל הדיווח או Admin
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const isAdmin = req.user.isAdmin;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid report ID format' });
    }
    
    // מציאת הדיווח תחילה
    const existingReport = await UserReport.findById(id);
    
    if (!existingReport) {
      return res.status(404).json({ ok: false, error: 'Report not found' });
    }
    
    // בדיקת הרשאות - רק בעל הדיווח או אדמין יכולים למחוק
    if (!isAdmin && existingReport.userId.toString() !== userId) {
      return res.status(403).json({ ok: false, error: 'Access denied. You can only delete your own reports' });
    }
    
    await UserReport.findByIdAndDelete(id);
    
    res.json({ ok: true, data: { message: 'Report deleted successfully', id } });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

module.exports = router;

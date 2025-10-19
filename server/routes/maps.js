const express = require('express');
const router = express.Router();
const Map = require('../models/Map');
const { authenticateToken, requireAdmin } = require('../authMiddleware');
const mongoose = require('mongoose');

// GET /api/maps?beachId= (פומבי)
router.get('/', async (req, res) => {
  try {
    const { beachId } = req.query;
    
    let query = {};
    
    if (beachId) {
      if (!mongoose.Types.ObjectId.isValid(beachId)) {
        return res.status(400).json({ ok: false, error: 'Invalid beachId format' });
      }
      query.beachId = beachId;
    }
    
    const maps = await Map.find(query)
      .populate('beachId', 'name location')
      .sort({ createdAt: -1 });
    
    res.json({ ok: true, data: maps });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// POST /api/maps – Admin בלבד
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { beachId, mapURL } = req.body;
    
    if (!beachId || !mapURL) {
      return res.status(400).json({ ok: false, error: 'beachId and mapURL are required' });
    }
    
    if (!mongoose.Types.ObjectId.isValid(beachId)) {
      return res.status(400).json({ ok: false, error: 'Invalid beachId format' });
    }
    
    // בדיקה אם כבר קיימת מפה לחוף זה
    const existingMap = await Map.findOne({ beachId });
    if (existingMap) {
      return res.status(409).json({ ok: false, error: 'Map already exists for this beach' });
    }
    
    const map = new Map({
      beachId,
      mapURL
    });
    
    await map.save();
    await map.populate('beachId', 'name location');
    
    res.status(201).json({ ok: true, data: map });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ ok: false, error: error.message });
    }
    res.status(500).json({ ok: false, error: error.message });
  }
});

// PUT /api/maps/:id – Admin בלבד
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid map ID format' });
    }
    
    const map = await Map.findByIdAndUpdate(id, req.body, { 
      new: true, 
      runValidators: true 
    }).populate('beachId', 'name location');
    
    if (!map) {
      return res.status(404).json({ ok: false, error: 'Map not found' });
    }
    
    res.json({ ok: true, data: map });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ ok: false, error: error.message });
    }
    res.status(500).json({ ok: false, error: error.message });
  }
});

// DELETE /api/maps/:id – Admin בלבד
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid map ID format' });
    }
    
    const map = await Map.findByIdAndDelete(id);
    
    if (!map) {
      return res.status(404).json({ ok: false, error: 'Map not found' });
    }
    
    res.json({ ok: true, data: { message: 'Map deleted successfully', id } });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

module.exports = router;

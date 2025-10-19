const express = require('express');
const router = express.Router();
const Subscription = require('../models/Subscription');
const { authenticateToken } = require('../authMiddleware');
const mongoose = require('mongoose');

// GET /api/subscriptions/me – מנויים של המשתמש
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const subscriptions = await Subscription.find({ userId })
      .sort({ startDate: -1 });
    
    // מציאת המנוי הפעיל הנוכחי
    const activeSubscription = subscriptions.find(sub => 
      !sub.endDate || sub.endDate > new Date()
    );
    
    res.json({ 
      ok: true, 
      data: {
        subscriptions,
        activeSubscription
      }
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// POST /api/subscriptions – יצירה/שדרוג מנוי
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { planType } = req.body;
    const userId = req.user.id;
    
    if (!planType) {
      return res.status(400).json({ ok: false, error: 'planType is required' });
    }
    
    const validPlans = ['Trial', 'Basic', 'Premium'];
    if (!validPlans.includes(planType)) {
      return res.status(400).json({ 
        ok: false, 
        error: `Invalid planType. Must be one of: ${validPlans.join(', ')}` 
      });
    }
    
    // בדיקה אם יש מנוי פעיל
    const activeSubscription = await Subscription.findOne({
      userId,
      $or: [
        { endDate: null },
        { endDate: { $gt: new Date() } }
      ]
    });
    
    if (activeSubscription) {
      // אם מנוי קיים פעיל - סיום המנוי הנוכחי
      activeSubscription.endDate = new Date();
      await activeSubscription.save();
    }
    
    // יצירת מנוי חדש
    const subscription = new Subscription({
      userId,
      planType,
      startDate: new Date(),
      endDate: planType === 'Trial' ? 
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) : // 7 ימים לטריאל
        null // ללא הגבלת זמן לתכניות אחרות
    });
    
    await subscription.save();
    
    res.status(201).json({ ok: true, data: subscription });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ ok: false, error: error.message });
    }
    res.status(500).json({ ok: false, error: error.message });
  }
});

// DELETE /api/subscriptions/:id – ביטול מנוי
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid subscription ID format' });
    }
    
    const subscription = await Subscription.findOne({ _id: id, userId });
    
    if (!subscription) {
      return res.status(404).json({ ok: false, error: 'Subscription not found or access denied' });
    }
    
    // בדיקה אם המנוי כבר בוטל
    if (subscription.endDate && subscription.endDate <= new Date()) {
      return res.status(409).json({ ok: false, error: 'Subscription is already cancelled' });
    }
    
    // ביטול המנוי על ידי הגדרת תאריך סיום לעכשיו
    subscription.endDate = new Date();
    await subscription.save();
    
    res.json({ 
      ok: true, 
      data: { 
        message: 'Subscription cancelled successfully', 
        subscription 
      } 
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

module.exports = router;

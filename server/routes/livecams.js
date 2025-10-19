const express = require('express');
const router = express.Router();
const LiveCam = require('../models/LiveCam');
const { authenticateToken, requireAdmin } = require('../authMiddleware');
const { validateLiveCamData } = require('../utils/livecamValidation');
const { successResponse, errorResponse } = require('../utils/validation');
const mongoose = require('mongoose');

// GET /api/livecams?beachId= → [ { streamUrl, provider, isActive, title } ]
router.get('/', async (req, res) => {
  try {
    const { beachId } = req.query;
    
    let query = { isActive: true };
    
    if (beachId) {
      if (!mongoose.Types.ObjectId.isValid(beachId)) {
        const response = errorResponse('Invalid beachId format', 'INVALID_INPUT', 400);
        return res.status(response.status).json(response.body);
      }
      query.beachId = beachId;
    }
    
    const livecams = await LiveCam.find(query)
      .populate('beachId', 'name location region')
      .sort({ createdAt: -1 })
      .lean();
    
    // עיצוב התגובה לפי הדרישות
    const formattedData = livecams.map(cam => ({
      _id: cam._id,
      beachId: cam.beachId._id,
      beachName: cam.beachId.name,
      beachLocation: cam.beachId.location,
      beachRegion: cam.beachId.region,
      streamUrl: cam.streamUrl,
      provider: cam.provider,
      isActive: cam.isActive,
      title: cam.title || `מצלמה חיה - ${cam.beachId.name}`,
      description: cam.description,
      createdAt: cam.createdAt,
      updatedAt: cam.updatedAt
    }));
    
    const response = successResponse(formattedData);
    res.status(response.status).json(response.body);
  } catch (error) {
    console.error('GET /livecams error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// POST /api/livecams (Admin) → יצירה/עדכון לפי beachId
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // ולידציה של נתוני הקלט
    const validation = validateLiveCamData(req.body);
    if (!validation.valid) {
      const response = errorResponse(validation.errors.join(', '), 'VALIDATION_ERROR', 400);
      return res.status(response.status).json(response.body);
    }
    
    const { beachId, streamUrl, provider, title, description, isActive = true } = validation.data;
    
    // וידוא שהחוף קיים
    const Beach = require('../models/Beach');
    const beach = await Beach.findById(beachId);
    if (!beach) {
      const response = errorResponse('Beach not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }
    
    // חיפוש מצלמה קיימת לחוף זה
    let existingCam = await LiveCam.findOne({ beachId });
    
    if (existingCam) {
      // עדכון מצלמה קיימת (upsert logic)
      existingCam.streamUrl = streamUrl;
      existingCam.provider = provider;
      existingCam.isActive = isActive;
      if (title !== undefined) existingCam.title = title;
      if (description !== undefined) existingCam.description = description;
      
      await existingCam.save();
      await existingCam.populate('beachId', 'name location region');
      
      const response = successResponse(existingCam, 200);
      res.status(response.status).json(response.body);
      
      console.log(`🎥 Updated live cam for beach ${beach.name} (${beachId})`);
    } else {
      // יצירת מצלמה חדשה
      const livecam = new LiveCam({
        beachId,
        streamUrl,
        provider,
        title,
        description,
        isActive
      });
      
      await livecam.save();
      await livecam.populate('beachId', 'name location region');
      
      const response = successResponse(livecam, 201);
      res.status(response.status).json(response.body);
      
      console.log(`🎥 Created new live cam for beach ${beach.name} (${beachId})`);
    }
  } catch (error) {
    console.error('POST /livecams error:', error);
    
    if (error.name === 'ValidationError') {
      const response = errorResponse(error.message, 'VALIDATION_ERROR', 400);
      return res.status(response.status).json(response.body);
    }
    
    if (error.code === 11000) {
      // Duplicate key error - should not happen with our upsert logic, but just in case
      const response = errorResponse('A live cam configuration conflict occurred', 'CONFLICT', 409);
      return res.status(response.status).json(response.body);
    }
    
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// PUT /api/livecams/:id (Admin)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      const response = errorResponse('Invalid livecam ID format', 'INVALID_INPUT', 400);
      return res.status(response.status).json(response.body);
    }
    
    // ולידציה של נתוני העדכון
    const validation = validateLiveCamData(req.body);
    if (!validation.valid) {
      const response = errorResponse(validation.errors.join(', '), 'VALIDATION_ERROR', 400);
      return res.status(response.status).json(response.body);
    }
    
    const livecam = await LiveCam.findByIdAndUpdate(id, validation.data, { 
      new: true, 
      runValidators: true 
    }).populate('beachId', 'name location region');
    
    if (!livecam) {
      const response = errorResponse('Live cam not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }
    
    console.log(`🎥 Updated live cam ${id} for beach ${livecam.beachId.name}`);
    
    const response = successResponse(livecam);
    res.status(response.status).json(response.body);
  } catch (error) {
    console.error('PUT /livecams/:id error:', error);
    
    if (error.name === 'ValidationError') {
      const response = errorResponse(error.message, 'VALIDATION_ERROR', 400);
      return res.status(response.status).json(response.body);
    }
    
    if (error.code === 11000) {
      const response = errorResponse('Live cam configuration conflict', 'CONFLICT', 409);
      return res.status(response.status).json(response.body);
    }
    
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

// DELETE /api/livecams/:id (Admin)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      const response = errorResponse('Invalid livecam ID format', 'INVALID_INPUT', 400);
      return res.status(response.status).json(response.body);
    }
    
    const livecam = await LiveCam.findByIdAndDelete(id);
    
    if (!livecam) {
      const response = errorResponse('Live cam not found', 'NOT_FOUND', 404);
      return res.status(response.status).json(response.body);
    }
    
    console.log(`🎥 Deleted live cam ${id}`);
    
    // Return 204 No Content for successful deletion
    res.status(204).send();
  } catch (error) {
    console.error('DELETE /livecams/:id error:', error);
    const response = errorResponse(error.message, 'SERVER_ERROR', 500);
    res.status(response.status).json(response.body);
  }
});

module.exports = router;

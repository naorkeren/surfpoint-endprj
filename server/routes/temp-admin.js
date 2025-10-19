const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Temporary endpoint to create Admin user
router.post('/create-admin', async (req, res) => {
  try {
    // Delete existing admin if exists
    await User.deleteOne({ email: 'admin@surfpoint.com' });
    
    // Create new admin
    const hash = await bcrypt.hash('admin123', 10);
    const adminUser = await User.create({
      email: 'admin@surfpoint.com',
      passwordHash: hash,
      fullName: 'System Admin',
      role: 'Admin' // Set directly as Admin
    });
    
    // Generate token
    const token = jwt.sign(
      { 
        id: adminUser._id.toString(),
        sub: adminUser._id.toString(), 
        name: adminUser.fullName, 
        email: adminUser.email,
        role: adminUser.role 
      }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );
    
    res.json({ 
      ok: true, 
      data: {
        message: 'Admin created successfully',
        user: {
          email: adminUser.email,
          role: adminUser.role,
          fullName: adminUser.fullName
        },
        token
      }
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

module.exports = router;

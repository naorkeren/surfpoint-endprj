require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/SurfingPointDB';

async function createAdmin() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ מחובר ל-MongoDB');

    const adminEmail = 'admin@sp.com';
    const adminPassword = '123456';

    // בדיקה אם המשתמש כבר קיים
    const existingUser = await User.findOne({ email: adminEmail });
    
    if (existingUser) {
      // עדכון משתמש קיים להיות Admin
      existingUser.role = 'Admin';
      existingUser.fullName = 'System Administrator';
      await existingUser.save();
      console.log('✅ משתמש עודכן ל-Admin:', adminEmail);
    } else {
      // יצירת משתמש Admin חדש
      const passwordHash = await bcrypt.hash(adminPassword, 10);
      
      const admin = new User({
        email: adminEmail,
        passwordHash,
        fullName: 'System Administrator',
        role: 'Admin',
        dateJoined: new Date(),
        location: {
          proximityRadius: 5,
          allowProximityNotifications: false
        }
      });
      
      await admin.save();
      console.log('✅ משתמש Admin נוצר בהצלחה!');
      console.log('📧 מייל:', adminEmail);
      console.log('🔑 סיסמה:', adminPassword);
    }

    mongoose.connection.close();
    console.log('✅ הסקריפט הסתיים בהצלחה!');
  } catch (error) {
    console.error('❌ שגיאה:', error);
    process.exit(1);
  }
}

createAdmin();


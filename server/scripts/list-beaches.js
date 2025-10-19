// server/scripts/list-beaches.js
// סקריפט לבדיקת החופים הקיימים במסד הנתונים

const { connect } = require('../db');
const Beach = require('../models/Beach');

async function listBeaches() {
  try {
    console.log('🔗 מתחבר למסד הנתונים...');
    await connect();
    console.log('✅ התחברות למסד הנתונים הושלמה\n');

    const beaches = await Beach.find({}, 'name slug location region image').sort({ name: 1 });
    
    console.log(`📊 נמצאו ${beaches.length} חופים במסד הנתונים:\n`);
    
    beaches.forEach((beach, index) => {
      console.log(`${index + 1}. ${beach.name}`);
      console.log(`   📍 מיקום: ${beach.location || 'לא מוגדר'}`);
      console.log(`   🏷️  Slug: ${beach.slug || 'לא מוגדר'}`);
      console.log(`   🖼️  תמונה: ${beach.image?.publicId || 'לא מוגדרת'}`);
      console.log(`   🔗 URL: ${beach.image?.url || 'לא מוגדר'}`);
      console.log('');
    });

    // יצירת תבנית JSON לעדכון
    console.log('📝 תבנית JSON לעדכון (העתק לקובץ beach-image-map.json):');
    console.log('='.repeat(60));
    
    const jsonTemplate = beaches.map(beach => ({
      name: beach.name,
      slug: beach.slug || beach.name.toLowerCase().replace(/\s+/g, '-').replace(/[^\w\-]+/g, ''),
      image: {
        publicId: `surfpoint/beaches/${beach.slug || beach.name.toLowerCase().replace(/\s+/g, '-')}`,
        url: `https://res.cloudinary.com/YOUR_CLOUD_NAME/image/upload/v1234567890/surfpoint/beaches/${beach.slug || beach.name.toLowerCase().replace(/\s+/g, '-')}.jpg`
      }
    }));

    console.log(JSON.stringify(jsonTemplate, null, 2));

  } catch (error) {
    console.error('❌ שגיאה:', error);
  } finally {
    process.exit(0);
  }
}

// הרצת הסקריפט
if (require.main === module) {
  listBeaches();
}

module.exports = { listBeaches };

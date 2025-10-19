const { connect } = require('./db');
const Beach = require('./models/Beach');

async function fixPublicIds() {
  try {
    await connect();
    console.log('מחובר ל-MongoDB');

    // שליפת כל החופים
    const beaches = await Beach.find({});
    console.log(`נמצאו ${beaches.length} חופים`);

    let updatedCount = 0;

    for (const beach of beaches) {
      if (beach.image && beach.image.publicId) {
        const currentPublicId = beach.image.publicId;
        
        // בדיקה אם כבר בפורמט הנכון
        if (currentPublicId.startsWith('beaches/') && currentPublicId.endsWith('/profile')) {
          console.log(`${beach.name}: כבר בפורמט נכון - ${currentPublicId}`);
          continue;
        }

        // יצירת publicId חדש בפורמט הנכון
        const newPublicId = `beaches/${currentPublicId}/profile`;
        
        // עדכון החוף
        await Beach.findByIdAndUpdate(beach._id, {
          'image.publicId': newPublicId
        });

        console.log(`${beach.name}: עודכן מ-"${currentPublicId}" ל-"${newPublicId}"`);
        updatedCount++;
      } else {
        console.log(`${beach.name}: אין image.publicId`);
      }
    }

    console.log(`\n✅ סיום! עודכנו ${updatedCount} חופים`);
    process.exit(0);

  } catch (error) {
    console.error('שגיאה:', error);
    process.exit(1);
  }
}

fixPublicIds();

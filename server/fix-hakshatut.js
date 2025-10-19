const { connect } = require('./db');
const Beach = require('./models/Beach');

async function fixHaKshatut() {
  try {
    await connect();
    console.log('מחובר ל-MongoDB');

    // מצא את HaKshatut ועדכן אותו
    const result = await Beach.findOneAndUpdate(
      { name: "HaKshatut" },
      { 'image.publicId': "beaches/hakshatut/profile" },
      { new: true }
    );

    if (result) {
      console.log('✅ HaKshatut עודכן ל-"beaches/hakshatut/profile"');
    } else {
      console.log('❌ HaKshatut לא נמצא');
    }

    process.exit(0);

  } catch (error) {
    console.error('שגיאה:', error);
    process.exit(1);
  }
}

fixHaKshatut();

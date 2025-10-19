const { connect } = require('./db');
const Beach = require('./models/Beach');

// מיפוי החופים לתמונות מוכנות מ-Unsplash
const beachImages = {
  "Olga Beach": "samples/landscapes/beach-boat",
  "HaKshatut": "samples/landscapes/beach-boat", 
  "HaTzuk Beach": "samples/landscapes/beach-boat",
  "Havatzelet Beach": "samples/landscapes/beach-boat",
  "HaZahav Beach": "samples/landscapes/beach-boat",
  "Palmachim Beach": "samples/landscapes/beach-boat",
  "Poleg Beach": "samples/landscapes/beach-boat",
  "Frishman Beach": "samples/landscapes/beach-boat",
  "Sanz Beach": "samples/landscapes/beach-boat",
  "Tzukey Dalton Beach": "samples/landscapes/beach-boat",
  "HaTzuk South Beach": "samples/landscapes/beach-boat",
  "HaTzuk North Beach": "samples/landscapes/beach-boat",
  "Bat Yam Beach": "samples/landscapes/beach-boat",
  "Gordon Beach": "samples/landscapes/beach-boat",
  "Hilton Beach": "samples/landscapes/beach-boat",
  "Kiryat Haim Beach": "samples/landscapes/beach-boat",
  "Acre Beach": "samples/landscapes/beach-boat",
  "Rosh HaNikra Beach": "samples/landscapes/beach-boat",
  "Shavei Zion Beach": "samples/landscapes/beach-boat",
  "Mikhmoret Beach": "samples/landscapes/beach-boat",
  "Habonim Beach": "samples/landscapes/beach-boat",
  "Bat Galim Beach": "samples/landscapes/beach-boat",
  "Dado Beach": "samples/landscapes/beach-boat",
  "Dor Beach": "samples/landscapes/beach-boat",
  "The Arches Beach": "samples/landscapes/beach-boat",
  "Manao Beach": "samples/landscapes/beach-boat",
  "HaDromi Beach": "samples/landscapes/beach-boat"
};

async function updateToNewCloudinary() {
  try {
    await connect();
    console.log('מחובר ל-MongoDB');

    const beaches = await Beach.find({});
    console.log(`נמצאו ${beaches.length} חופים`);

    let updatedCount = 0;

    for (const beach of beaches) {
      const beachName = beach.name;
      const publicId = beachImages[beachName] || "samples/landscapes/beach-boat";
      
      // עדכון החוף עם ה-publicId החדש
      await Beach.findByIdAndUpdate(beach._id, {
        'image.publicId': publicId,
        'image.url': `https://res.cloudinary.com/dgepat7za/image/upload/${publicId}`
      });
      
      console.log(`✅ ${beachName}: עודכן ל-"${publicId}"`);
      updatedCount++;
    }

    console.log(`\n📊 סיכום:`);
    console.log(`✅ עודכנו: ${updatedCount} חופים`);
    console.log(`🎯 Cloud Name החדש: dgepat7za`);
    
    process.exit(0);

  } catch (error) {
    console.error('שגיאה:', error);
    process.exit(1);
  }
}

updateToNewCloudinary();

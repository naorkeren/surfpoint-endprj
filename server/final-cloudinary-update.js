const { connect } = require('./db');
const Beach = require('./models/Beach');

// רשימת כל ה-publicIds מה-URLs שקיבלתי
const cloudinaryImages = [
  "profile_o28abn",
  "profile_cxjz3o", 
  "profile_bfasgv",
  "profile_l8vs6o",
  "profile_gpvnag",
  "profile_asqymq",
  "profile_ywzk92",
  "profile_phjoln",
  "profile_kwjjem",
  "profile_ylhyi1",
  "profile_dx5gye",
  "profile_yf3ag6",
  "profile_isbrht",
  "profile_bytewo",
  "profile_uznbno",
  "profile_vnqt3c",
  "profile_blduqq",
  "profile_nmpnu6",
  "profile_itaomk",
  "profile_nnrlmn",
  "profile_m5vsyy",
  "profile_j4dtvc",
  "profile_alcsxp",
  "profile_of8ve3",
  "profile_aj3ggn"
];

async function finalCloudinaryUpdate() {
  try {
    await connect();
    console.log('מחובר ל-MongoDB');

    const beaches = await Beach.find({});
    console.log(`נמצאו ${beaches.length} חופים`);

    let updatedCount = 0;

    for (let i = 0; i < beaches.length; i++) {
      const beach = beaches[i];
      // כל חוף יקבל תמונה לפי הסדר, או תמונה ראשונה אם אין מספיק
      const publicId = cloudinaryImages[i] || cloudinaryImages[0];
      
      // עדכון החוף עם ה-publicId החדש
      await Beach.findByIdAndUpdate(beach._id, {
        'image.publicId': publicId,
        'image.url': `https://res.cloudinary.com/dgepat7za/image/upload/${publicId}`
      });
      
      console.log(`✅ ${beach.name}: עודכן ל-"${publicId}"`);
      updatedCount++;
    }

    console.log(`\n🎉 סיכום סופי:`);
    console.log(`✅ עודכנו: ${updatedCount} חופים`);
    console.log(`🎯 Cloud Name: dgepat7za`);
    console.log(`📸 התמונות מ-Cloudinary מוכנות!`);
    
    process.exit(0);

  } catch (error) {
    console.error('שגיאה:', error);
    process.exit(1);
  }
}

finalCloudinaryUpdate();

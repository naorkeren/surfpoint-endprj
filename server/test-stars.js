const { connect } = require('./db');
const BeachStar = require('./models/BeachStar');
const Favourite = require('./models/Favourite');
const Beach = require('./models/Beach');
const User = require('./models/User');

async function testStars() {
  try {
    await connect();
    console.log('Connected to MongoDB');

    // מוצאים חוף ומשתמש לטסט
    const beach = await Beach.findOne();
    const user = await User.findOne();

    if (!beach || !user) {
      console.log('Need at least one beach and one user for testing');
      return;
    }

    console.log(`Testing with beach: ${beach.name}`);
    console.log(`Testing with user: ${user.email}`);

    // מוודאים שהחוף מתחיל עם 0 כוכבים
    await Beach.findByIdAndUpdate(beach._id, { starsCount: 0 });

    // ניקוי נתונים ישנים
    await BeachStar.deleteMany({ userId: user._id, beachId: beach._id });
    await Favourite.deleteMany({ userId: user._id, beachId: beach._id });
    console.log('Cleaned up old test data');

    // יצירת כוכב
    const star = new BeachStar({
      userId: user._id,
      beachId: beach._id
    });
    await star.save();
    console.log('Star created successfully');

    // הוספה למועדפים
    const favourite = new Favourite({
      userId: user._id,
      beachId: beach._id
    });
    await favourite.save();
    console.log('Added to favourites successfully');

    // עדכון מספר הכוכבים בחוף
    await Beach.findByIdAndUpdate(beach._id, { $inc: { starsCount: 1 } });

    // בדיקת התוצאה
    const updatedBeach = await Beach.findById(beach._id);
    console.log(`Beach stars count: ${updatedBeach.starsCount}`);

    // בדיקת מועדפים
    const favouriteCount = await Favourite.countDocuments({ userId: user._id });
    console.log(`User favourites count: ${favouriteCount}`);

    // בדיקת ביטול כוכב
    await BeachStar.deleteOne({ _id: star._id });
    await Favourite.deleteOne({ _id: favourite._id });
    await Beach.findByIdAndUpdate(beach._id, { $inc: { starsCount: -1 } });

    const finalBeach = await Beach.findById(beach._id);
    console.log(`Beach stars count after removal: ${finalBeach.starsCount}`);

    console.log('Star system test completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Test failed:', error);
    process.exit(1);
  }
}
testStars();

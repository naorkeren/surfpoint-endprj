// server/scripts/seed-beach-images.js
// סקריפט חד-פעמי לעדכון תמונות החופים עם publicId מ-Cloudinary

const { connect } = require('../db');
const Beach = require('../models/Beach');

// פונקציה ליצירת slug מהשם
function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // החלף רווחים במקפים
    .replace(/[^\w\-]+/g, '') // הסר תווים מיוחדים
    .replace(/\-\-+/g, '-') // החלף מקפים כפולים במקף יחיד
    .replace(/^-+/, '') // הסר מקפים מההתחלה
    .replace(/-+$/, ''); // הסר מקפים מהסוף
}

// קריאת נתוני החופים מקובץ JSON
const beachImageData = require('../data/beach-image-map.json');

async function seedBeachImages() {
  try {
    console.log('🔗 מתחבר למסד הנתונים...');
    await connect();
    console.log('✅ התחברות למסד הנתונים הושלמה');

    let updatedCount = 0;
    let createdSlugs = 0;

    for (const beachData of beachImageData) {
      try {
        // קודם נחפש לפי slug אם קיים
        let beach = await Beach.findOne({ slug: beachData.slug });
        
        if (!beach) {
          // אם לא נמצא לפי slug, נחפש לפי שם
          beach = await Beach.findOne({ name: beachData.name });
          
          if (beach && !beach.slug) {
            // אם נמצא לפי שם אבל אין לו slug, ניצור slug
            beach.slug = beachData.slug || slugify(beach.name);
            createdSlugs++;
            console.log(`📝 יוצר slug עבור ${beach.name}: ${beach.slug}`);
          }
        }

        if (beach) {
          // עדכון התמונה ו-slug בלבד (לא נוגעים ב-location)
          const updateData = {
            slug: beachData.slug || slugify(beach.name),
            image: {
              publicId: beachData.image.publicId,
              url: beachData.image.url
            }
          };
          
          await Beach.updateOne({ _id: beach._id }, { $set: updateData });
          updatedCount++;
          console.log(`✅ עודכן חוף: ${beach.name} (${beach.slug})`);
        } else {
          console.log(`⚠️  לא נמצא חוף: ${beachData.name}`);
        }
      } catch (error) {
        console.error(`❌ שגיאה בעדכון חוף ${beachData.name}:`, error.message);
      }
    }

    console.log('\n📊 סיכום:');
    console.log(`✅ ${updatedCount} חופים עודכנו בהצלחה`);
    console.log(`📝 ${createdSlugs} slugs נוצרו`);
    console.log('🎉 הסקריפט הושלם בהצלחה!');

  } catch (error) {
    console.error('❌ שגיאה כללית:', error);
  } finally {
    process.exit(0);
  }
}

// הרצת הסקריפט
if (require.main === module) {
  seedBeachImages();
}

module.exports = { seedBeachImages, slugify };

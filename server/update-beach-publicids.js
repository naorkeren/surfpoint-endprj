const { connect } = require('./db');
const Beach = require('./models/Beach');

// המיפוי הנכון מה-JSON שקיבלנו מהחבר
const correctMapping = {
  "Olga Beach": "beaches/olga-beach/profile",
  "HaKshatut": "beaches/hakshatut/profile", // נוסיף גם את זה
  "HaTzuk Beach": "beaches/hatzuk-beach/profile",
  "Havatzelet Beach": "beaches/havatzelet-beach/profile",
  "HaZahav Beach": "beaches/hazahav-beach/profile",
  "Palmachim Beach": "beaches/palmachim-beach/profile",
  "Habonim Beach": "beaches/habonim-beach/profile",
  "Bat Galim Beach": "beaches/bat-galim-beach/profile",
  "Golan Beach": "beaches/golan-beach/profile",
  "Dado Beach": "beaches/dado-beach/profile",
  "Dor Beach": "beaches/dor-beach/profile",
  "The Arches Beach": "beaches/the-arches-beach/profile",
  "Bat Yam Beach": "beaches/bat-yam-beach/profile",
  "Gordon Beach": "beaches/gordon-beach/profile",
  "Frishman Beach": "beaches/frishman-beach/profile",
  "HaTzuk South Beach": "beaches/hatzuk-south-beach/profile",
  "HaTzuk North Beach": "beaches/hatzuk-north-beach/profile",
  "Hilton Beach": "beaches/hilton-beach/profile",
  "Kiryat Haim Beach": "beaches/kiryat-haim-beach/profile",
  "Acre Beach": "beaches/acre-beach/profile",
  "Rosh HaNikra Beach": "beaches/rosh-hanikra-beach/profile",
  "Shavei Zion Beach": "beaches/shavei-zion-beach/profile",
  "Mikhmoret Beach": "beaches/mikhmoret-beach/profile",
  "Poleg Beach": "beaches/poleg-beach/profile",
  "Sanz Beach": "beaches/sanz-beach/profile",
  "Tzukey Dalton Beach": "beaches/tzukey-dalton-beach/profile",
  "Hofei Golan Beach": "beaches/hofei-golan-beach/profile"
};

async function updatePublicIds() {
  try {
    await connect();
    console.log('מחובר ל-MongoDB');

    const beaches = await Beach.find({});
    console.log(`נמצאו ${beaches.length} חופים`);

    let updatedCount = 0;
    let notFoundCount = 0;

    for (const beach of beaches) {
      const beachName = beach.name;
      const correctPublicId = correctMapping[beachName];
      
      if (correctPublicId) {
        // עדכון החוף עם ה-publicId הנכון
        await Beach.findByIdAndUpdate(beach._id, {
          'image.publicId': correctPublicId
        });
        
        console.log(`✅ ${beachName}: עודכן ל-"${correctPublicId}"`);
        updatedCount++;
      } else {
        console.log(`❌ ${beachName}: לא נמצא במיפוי`);
        notFoundCount++;
      }
    }

    console.log(`\n📊 סיכום:`);
    console.log(`✅ עודכנו: ${updatedCount} חופים`);
    console.log(`❌ לא נמצאו: ${notFoundCount} חופים`);
    
    process.exit(0);

  } catch (error) {
    console.error('שגיאה:', error);
    process.exit(1);
  }
}

updatePublicIds();

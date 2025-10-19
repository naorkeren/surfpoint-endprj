// ייבוא mongoose לניהול סכמות ומדגמים
const m = require('mongoose');

// הגדרת סכמת ההתראות במסד הנתונים MongoDB
// הסכמה מגדירה את המבנה והאילוצים של כל רשומת התראה במערכת
const s = new m.Schema({
  // מזהה המשתמש שהתראה מיועדת לו
  userId:{type:m.Types.ObjectId,ref:'User',required:true,index:true},
  // מזהה החוף שהתראה מתייחסת אליו
  beachId:{type:m.Types.ObjectId,ref:'Beach',required:true,index:true},
  // תוכן ההתראה
  message:{type:String,required:true},
  // סוג ההתראה - תנאים אידיאליים, כללי, או התראה
  type:{type:String,enum:['ideal','general','alert'],default:'general'},
  // האם המשתמש כבר קרא את ההתראה
  isRead:{type:Boolean,default:false},
  // תאריך שליחת ההתראה
  dateSent:{type:Date,default:Date.now},
  // מטא-דאטה נוספת
  meta:{
    // דלי זמן לפירוק כפילויות - פורמט YYYYMMDDHH
    bucket:{type:String,index:true}, // YYYYMMDDHH format for deduplication
    // נתוני התחזית שהובילו להתראה
    forecastData:{
      waveHeight:Number, // גובה הגלים
      windSpeed:Number, // מהירות הרוח
      temperature:Number // טמפרטורה
    }
  }
},{timestamps:true,collection:'Notifications'});

// יצירת אינדקסים לחיפושים יעילים
// אינדקס לחיפוש לפי משתמש וסטטוס קריאה
s.index({userId:1,isRead:1});
// אינדקס לחיפוש לפי משתמש ותאריך (עבור pagination)
s.index({userId:1,dateSent:-1}); // For pagination
// אינדקס ייחודי למניעת כפילויות
// מבטיח שלא יהיו שתי התראות זהות לאותו משתמש, חוף ודלי זמן
s.index({userId:1,beachId:1,'meta.bucket':1},{unique:true,sparse:true}); // Deduplication

// ייצוא המודל לשימוש בקבצים אחרים במערכת
module.exports = m.model('Notification', s);

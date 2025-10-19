const mongoose = require('mongoose');
const SurfForecast = require('./models/SurfForecast');

async function checkRecent() {
  try {
    await mongoose.connect('mongodb://localhost:27017/SurfingPointDB');
    console.log('מחובר ל-MongoDB');
    
    const recent = await SurfForecast.find({source: 'open-meteo'})
      .sort({ingestedAt: -1})
      .limit(3);
    
    console.log('תחזיות אחרונות:');
    recent.forEach((f, i) => {
      console.log(`${i+1}. תאריך: ${f.forecastDate.toISOString()}, נטען: ${f.ingestedAt.toISOString()}, גובה גלים: ${f.waveHeight}m`);
    });
    
    console.log(`\nסה"כ תחזיות: ${recent.length}`);
    
  } catch (error) {
    console.error('שגיאה:', error);
  } finally {
    await mongoose.disconnect();
    console.log('מנותק מ-MongoDB');
  }
}

checkRecent();

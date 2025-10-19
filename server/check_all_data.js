const mongoose = require('mongoose');
const SurfForecast = require('./models/SurfForecast');

async function checkAllData() {
  try {
    await mongoose.connect('mongodb://localhost:27017/SurfingPointDB');
    console.log('מחובר ל-MongoDB');
    
    // בדיקת כל הרשומות
    const allResults = await SurfForecast.find({}).sort({ forecastDate: -1 }).limit(10);
    console.log(`\nסה"כ רשומות במסד: ${allResults.length}`);
    
    if (allResults.length > 0) {
      console.log('\nרשומות אחרונות:');
      allResults.forEach((forecast, index) => {
        console.log(`\nרשומה ${index + 1}:`);
        console.log(`- source: ${forecast.source}`);
        console.log(`- beachId: ${forecast.beachId}`);
        console.log(`- forecastDate: ${forecast.forecastDate}`);
        console.log(`- waveHeight: ${forecast.waveHeight}`);
        console.log(`- windSpeed: ${forecast.windSpeed}`);
        console.log(`- temperature: ${forecast.temperature}`);
        console.log(`- ingestedAt: ${forecast.ingestedAt}`);
      });
    }
    
    // בדיקת sources שונים
    const sources = await SurfForecast.distinct('source');
    console.log(`\nSources במסד: ${sources.join(', ')}`);
    
    // בדיקת רשומות לפי source
    for (const source of sources) {
      const count = await SurfForecast.countDocuments({ source });
      console.log(`- ${source}: ${count} רשומות`);
    }
    
  } catch (error) {
    console.error('שגיאה:', error);
  } finally {
    await mongoose.disconnect();
    console.log('מנותק מ-MongoDB');
  }
}

checkAllData();

const mongoose = require('mongoose');
const SurfForecast = require('./models/SurfForecast');

async function checkData() {
  try {
    await mongoose.connect('mongodb://localhost:27017/SurfingPointDB');
    console.log('מחובר ל-MongoDB');
    
    const results = await SurfForecast.find(
      { source: 'open-meteo' },
      { 
        beachId: 1, 
        forecastDate: 1, 
        waveHeight: 1, 
        windSpeed: 1, 
        temperature: 1, 
        windDirectionDeg: 1, 
        waveDirectionDeg: 1, 
        wavePeriodSec: 1, 
        source: 1, 
        ingestedAt: 1 
      }
    ).sort({ forecastDate: -1 }).limit(5);
    
    console.log('תוצאות:');
    console.log(JSON.stringify(results, null, 2));
    console.log(`\nמספר רשומות: ${results.length}`);
    
    // בדיקת ערכים
    if (results.length > 0) {
      console.log('\nבדיקת ערכים:');
      results.forEach((forecast, index) => {
        console.log(`\nרשומה ${index + 1}:`);
        console.log(`- forecastDate: ${forecast.forecastDate}`);
        console.log(`- waveHeight: ${forecast.waveHeight} (צריך להיות 0-20)`);
        console.log(`- windSpeed: ${forecast.windSpeed} (צריך להיות 0-200)`);
        console.log(`- temperature: ${forecast.temperature} (צריך להיות -10 עד 50)`);
        console.log(`- windDirectionDeg: ${forecast.windDirectionDeg} (צריך להיות 0-360)`);
        console.log(`- waveDirectionDeg: ${forecast.waveDirectionDeg} (צריך להיות 0-360)`);
        console.log(`- wavePeriodSec: ${forecast.wavePeriodSec}`);
        console.log(`- ingestedAt: ${forecast.ingestedAt}`);
      });
    } else {
      console.log('לא נמצאו רשומות עם source: "open-meteo"');
    }
    
  } catch (error) {
    console.error('שגיאה:', error);
  } finally {
    await mongoose.disconnect();
    console.log('מנותק מ-MongoDB');
  }
}

checkData();

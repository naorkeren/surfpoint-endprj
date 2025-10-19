const SurfForecasts = require('../models/SurfForecast');
const Beaches = require('../models/Beach');
const OpenMeteoAdapter = require('../adapters/forecast/open-meteo');
const openMeteo = new OpenMeteoAdapter();

async function runIngest({ windowHours = 72 } = {}) {
  // שליפה רק מחופים עם קואורדינטות
  const beaches = await Beaches.find(
    { 
      $or: [
        { 'location.coordinates': { $exists: true, $ne: null } },
        { 'coordinates.latitude': { $exists: true }, 'coordinates.longitude': { $exists: true } }
      ]
    },
    { _id: 1, name: 1, location: 1, coordinates: 1 }
  ).lean();

  let upserts = 0;

  for (const beach of beaches) {
    let lat, lng;
    
    // בדיקה אם יש location.coordinates (GeoJSON)
    if (beach.location && beach.location.coordinates) {
      [lng, lat] = beach.location.coordinates; // GeoJSON: [lng, lat]
    } 
    // בדיקה אם יש coordinates.latitude/longitude
    else if (beach.coordinates && beach.coordinates.latitude && beach.coordinates.longitude) {
      lat = beach.coordinates.latitude;
      lng = beach.coordinates.longitude;
    } else {
      console.warn(`Beach ${beach.name} has no valid coordinates, skipping`);
      continue;
    }
    
    const dtos = await openMeteo.fetchUnified(lat, lng, { windowHours });

    for (const f of dtos) {
      const q = { beachId: beach._id, forecastDate: f.forecastDate, source: 'open-meteo' };
      const u = {
        $set: {
          waveHeight: f.waveHeight,
          windSpeed: f.windSpeed,
          temperature: f.temperature,
          windDirectionDeg: f.windDirection, // השמות מהמתאם
          waveDirectionDeg: f.waveDirection,
          wavePeriodSec: f.wavePeriod,
          units: { waveHeight: 'm', windSpeed: 'km/h', temperature: '°C' },
          ingestedAt: new Date(),
          source: 'open-meteo'
        }
      };
      const r = await SurfForecasts.updateOne(q, u, { upsert: true });
      if (r.upsertedCount || r.matchedCount) upserts++;
    }
  }

  return { ok: true, upserts };
}

module.exports = { runIngest };

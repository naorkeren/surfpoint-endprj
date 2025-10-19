const router = require('express').Router();
const Beaches = require('../models/Beach');
const SurfForecasts = require('../models/SurfForecast');
const openMeteo = require('../adapters/forecast/open-meteo');
const { requireAuth, requireRole } = require('../authMiddleware');

// רק אדמין
router.post('/forecasts/ingest-now', requireAuth, requireRole('Admin'), async (req, res, next) => {
  try {
    const { beachId } = req.query;
    if (!beachId) return res.status(400).json({ ok: false, error: { code: 'NO_ID', message: 'beachId required' } });

    const beach = await Beaches.findById(beachId).lean();
    
    let lat, lng;
    
    // בדיקה אם יש location.coordinates (GeoJSON)
    if (beach?.location?.coordinates) {
      [lng, lat] = beach.location.coordinates; // GeoJSON: [lng, lat]
    } 
    // בדיקה אם יש coordinates.latitude/longitude
    else if (beach?.coordinates?.latitude && beach?.coordinates?.longitude) {
      lat = beach.coordinates.latitude;
      lng = beach.coordinates.longitude;
    } else {
      return res.status(400).json({ ok: false, error: { code: 'NO_COORDS', message: 'Beach has no coordinates' } });
    }

    const dtos = await openMeteo.fetchUnified(lat, lng, { windowHours: 72 });

    let upserts = 0;
    for (const f of dtos) {
      const q = { beachId: beach._id, forecastDate: f.forecastDate, source: 'open-meteo' };
      const u = {
        $set: {
          waveHeight: f.waveHeight,
          windSpeed: f.windSpeed,
          temperature: f.temperature,
          windDirectionDeg: f.windDirection,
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

    return res.json({ ok: true, upserts, sample: dtos.slice(0, 3) });
  } catch (e) { next(e); }
});

module.exports = router;

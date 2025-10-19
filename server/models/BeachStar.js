const m = require('mongoose');
// מודל כוכבים לחופים: מגדיר קשר בין משתמש לחוף שהוא העניק לו כוכב
const s = new m.Schema({
  userId: { type: m.Types.ObjectId, ref: 'User', required: true, index: true },
  beachId: { type: m.Types.ObjectId, ref: 'Beach', required: true }
}, { timestamps: true, collection: 'BeachStars' });

// מונע כפילויות - משתמש יכול לתת כוכב לחוף רק פעם אחת
s.index({ userId: 1, beachId: 1 }, { unique: true });

module.exports = m.model('BeachStar', s);

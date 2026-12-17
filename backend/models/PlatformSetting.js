const mongoose = require('mongoose');

const PlatformSettingSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'platform' },
  pointsPerRupee: { type: Number, default: 1 },
  callPointsPerMinute: { type: Number, default: 10 },
  bookingCommissionRate: { type: Number, default: 0.10 },
  callPlatformShare: { type: Number, default: 0.20 },
  minTopupInr: { type: Number, default: 100 },
  supportEmail: { type: String, default: 'support@skillsathi.com' },
}, { timestamps: true });

module.exports = mongoose.model('PlatformSetting', PlatformSettingSchema);

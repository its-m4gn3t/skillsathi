const mongoose = require('mongoose');

const PlanSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  audience: {
    type: String,
    enum: ['all', 'Shishya', 'Guru'],
    default: 'all',
  },
  priceMonthly: { type: Number, default: 0, min: 0 },
  priceYearly: { type: Number, default: 0, min: 0 },
  includedPoints: { type: Number, default: 0, min: 0 },
  commissionRate: { type: Number, min: 0, max: 1, default: null },
  features: { type: [String], default: [] },
  active: { type: Boolean, default: true },
  isPremium: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  popular: { type: Boolean, default: false },
}, { timestamps: true });

PlanSchema.index({ active: 1, order: 1 });

module.exports = mongoose.model('Plan', PlanSchema);

const mongoose = require('mongoose');

const PointTransactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: [
      'topup',
      'booking_commission',
      'call_charge',
      'call_earning',
      'admin_adjust',
      'refund',
      'plan_bonus',
      'ai_charge',
      'ai_refund',
      'qa_reward',
    ],
    required: true,
  },
  points: {
    type: Number,
    required: true,
  },
  bucket: {
    type: String,
    enum: ['purchased_points', 'bonus_points', 'earnable_balance'],
    default: 'purchased_points',
  },
  balanceAfter: {
    type: Number,
    required: true,
  },
  description: {
    type: String,
  },
  refType: {
    type: String,
  },
  refId: {
    type: mongoose.Schema.Types.Mixed,
  },
  idempotencyKey: {
    type: String,
    unique: true,
    sparse: true,
  },
}, { timestamps: true });

PointTransactionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('PointTransaction', PointTransactionSchema);

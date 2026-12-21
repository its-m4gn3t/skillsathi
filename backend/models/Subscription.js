const mongoose = require('mongoose');

const SubscriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  planCode: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'cancelled', 'expired'],
    default: 'active',
  },
  billingInterval: {
    type: String,
    enum: ['monthly', 'yearly'],
    required: true,
  },
  startedAt: {
    type: Date,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  paymentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment',
  },
  isComplimentary: { type: Boolean, default: false },
  grantedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  grantReason: { type: String, default: '' },
}, { timestamps: true });

SubscriptionSchema.index({ user: 1, status: 1 });
SubscriptionSchema.index({ paymentId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Subscription', SubscriptionSchema);

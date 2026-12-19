const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  purpose: {
    type: String,
    enum: ['points', 'booking', 'subscription'],
    required: true,
  },
  amountInr: {
    type: Number,
    required: true,
  },
  points: {
    type: Number,
    default: 0,
  },
  planCode: {
    type: String,
  },
  billingInterval: {
    type: String,
    enum: ['monthly', 'yearly'],
  },
  provider: {
    type: String,
    enum: ['razorpay', 'esewa', 'khalti'],
    default: 'razorpay',
  },
  status: {
    type: String,
    enum: ['created', 'paid', 'failed', 'refunded'],
    default: 'created',
  },
  providerOrderId: {
    type: String,
    index: true,
  },
  providerPaymentId: {
    type: String,
  },
  signatureVerified: {
    type: Boolean,
    default: false,
  },
  meta: {
    type: mongoose.Schema.Types.Mixed,
  },
  idempotencyKey: {
    type: String,
    unique: true,
    sparse: true,
  },
}, { timestamps: true });

module.exports = mongoose.model('Payment', PaymentSchema);

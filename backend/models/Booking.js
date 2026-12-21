const mongoose = require('mongoose');

const StatusHistorySchema = new mongoose.Schema({
  status: { type: String, required: true },
  at: { type: Date, default: Date.now },
  by: { type: mongoose.Schema.ObjectId, ref: 'User' },
}, { _id: false });

const BookingSchema = new mongoose.Schema({
  shishya: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  guru: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  skill: { type: mongoose.Schema.ObjectId, ref: 'Skill', required: true },
  workshop: { type: mongoose.Schema.ObjectId, ref: 'Workshop' },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  durationMinutes: { type: Number, default: 60 },
  sessionType: { type: String, enum: ['online', 'in_person', 'call'], default: 'online' },
  subtotal: { type: Number, default: 0 },
  commissionRate: { type: Number, default: 0.1 },
  commissionAmount: { type: Number, default: 0 },
  guruEarning: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['Pending', 'Confirmed', 'Completed', 'Cancelled'],
    default: 'Pending',
  },
  cancelledBy: { type: mongoose.Schema.ObjectId, ref: 'User' },
  cancelReason: { type: String },
  statusHistory: [StatusHistorySchema],
  paymentDetails: {
    razorpayOrderId: String,
    razorpayPaymentId: String,
    paymentStatus: { type: String, default: 'Pending' },
  },
  notes: { type: String },
  contractSigned: { type: Boolean, default: false },
  contractSignedAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Booking', BookingSchema);

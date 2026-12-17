const mongoose = require('mongoose');

const CallSessionSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.ObjectId, ref: 'Booking', required: true },
  caller: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  callee: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['voice', 'video'], default: 'video' },
  roomId: { type: String, unique: true, required: true },
  status: {
    type: String,
    enum: ['ringing', 'active', 'ended', 'rejected', 'missed', 'failed'],
    default: 'ringing',
  },
  startedAt: { type: Date, default: Date.now },
  answeredAt: { type: Date },
  endedAt: { type: Date },
  durationSeconds: { type: Number, default: 0 },
  pointsPerMinute: { type: Number, default: 10 },
  pointsCharged: { type: Number, default: 0 },
  billedMinutes: { type: Number, default: 0 },
  endedBy: { type: mongoose.Schema.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('CallSession', CallSessionSchema);

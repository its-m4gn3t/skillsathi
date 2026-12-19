const mongoose = require('mongoose');

const FreeClassSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  guru: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skill: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill' },
  startsAt: { type: Date, required: true },
  durationMinutes: { type: Number, default: 45, min: 15, max: 240 },
  meetingUrl: { type: String, trim: true },
  capacity: { type: Number, default: 100, min: 1 },
  attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  tags: { type: [String], default: [] },
  status: { type: String, enum: ['scheduled', 'live', 'completed', 'cancelled'], default: 'scheduled' },
}, { timestamps: true });

FreeClassSchema.index({ startsAt: 1 });
FreeClassSchema.index({ guru: 1 });

module.exports = mongoose.model('FreeClass', FreeClassSchema);

const mongoose = require('mongoose');

const WorkshopSchema = new mongoose.Schema({
  guru: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  skill: { type: mongoose.Schema.ObjectId, ref: 'Skill' },
  dateTime: { type: Date, required: true },
  durationMinutes: { type: Number, required: true },
  seatLimit: { type: Number, required: true },
  seatsBooked: { type: Number, default: 0 },
  price: { type: Number, default: 0 },
  mode: { type: String, enum: ['Online', 'Offline'], default: 'Online' },
  location: { type: String },
  meetingLink: { type: String, default: null },
  liveLink: { type: String, default: null },
  videoUrl: { type: String, default: null },
  tags: { type: [String], default: [] },
  participants: [{ type: mongoose.Schema.ObjectId, ref: 'User' }],
}, { timestamps: true });

module.exports = mongoose.model('Workshop', WorkshopSchema);

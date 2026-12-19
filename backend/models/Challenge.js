const mongoose = require('mongoose');

const ChallengeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
  tags: { type: [String], default: [] },
  startAt: { type: Date },
  endAt: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['active', 'closed'], default: 'active' },
}, { timestamps: true });

ChallengeSchema.index({ status: 1, endAt: 1 });

module.exports = mongoose.model('Challenge', ChallengeSchema);

const mongoose = require('mongoose');

const AITutorSessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  mode: {
    type: String,
    enum: ['socratic', 'code_review', 'drill', 'guru_copilot'],
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'failed', 'refunded'],
    default: 'active',
  },
  turns: [
    {
      role: { type: String, enum: ['user', 'tutor'] },
      content: { type: String },
      createdAt: { type: Date, default: Date.now },
    },
  ],
  summary: {
    takeaways: { type: [String], default: [] },
    masteryGaps: { type: [String], default: [] },
    nextDrill: { type: String, default: '' },
  },
}, { timestamps: true });

module.exports = mongoose.model('AITutorSession', AITutorSessionSchema);

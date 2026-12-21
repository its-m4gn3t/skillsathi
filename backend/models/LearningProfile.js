const mongoose = require('mongoose');

const LearningProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  goal: { type: String, trim: true, default: '' },
  skillLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
  reason: { type: String, trim: true, default: '' },
  dailyStudyMinutes: { type: Number, min: 0, default: 30 },
  preferredLanguage: { type: String, enum: ['en', 'ne'], default: 'en' },
  targetDate: { type: Date, default: null },
  learningInterests: { type: [String], default: [] },
  explanationStyle: { type: String, enum: ['simple', 'detailed', 'analogy', 'code-first'], default: 'simple' },
}, { timestamps: true });

module.exports = mongoose.model('LearningProfile', LearningProfileSchema);

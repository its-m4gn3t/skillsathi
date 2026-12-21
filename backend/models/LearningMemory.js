const mongoose = require('mongoose');

const LearningMemorySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  topicsStudied: { type: [String], default: [] },
  completedExercises: { type: [String], default: [] },
  weakAreas: { type: [String], default: [] },
  strongAreas: { type: [String], default: [] },
  currentRoadmap: { type: String, default: '' },
  consentGiven: { type: Boolean, default: false },
  lastUpdated: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('LearningMemory', LearningMemorySchema);

const mongoose = require('mongoose');

const RoadmapProgressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  roadmapSlug: { type: String, required: true },
  moduleTitle: { type: String, required: true },
  lesson: { type: String, required: true },
  completedAt: { type: Date, default: Date.now },
}, { timestamps: true });

RoadmapProgressSchema.index({ user: 1, roadmapSlug: 1, moduleTitle: 1, lesson: 1 }, { unique: true });

module.exports = mongoose.model('RoadmapProgress', RoadmapProgressSchema);

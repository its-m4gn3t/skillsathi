const mongoose = require('mongoose');

const MilestoneSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  days: { type: Number, default: 7 },
  completed: { type: Boolean, default: false },
  tasks: [{ type: String }],
}, { _id: true });

const LearningPlanSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  goal: { type: String, default: '' },
  totalDays: { type: Number, default: 30 },
  milestones: [MilestoneSchema],
  status: { type: String, enum: ['active', 'completed', 'archived'], default: 'active' },
}, { timestamps: true });

module.exports = mongoose.model('LearningPlan', LearningPlanSchema);

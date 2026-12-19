const mongoose = require('mongoose');

const JobSchema = new mongoose.Schema({
  poster: { type: mongoose.Schema.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  company: { type: String, trim: true, maxlength: 120, default: '' },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  skills: {
    type: [String],
    default: [],
    validate: [(value) => Array.isArray(value) && value.length > 0, 'At least one skill is required'],
  },
  location: { type: String, trim: true, maxlength: 120, default: '' },
  type: {
    type: String,
    enum: ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'],
    default: 'Full-time',
  },
  salaryRange: { type: String, trim: true, maxlength: 80, default: '' },
  status: { type: String, enum: ['open', 'closed'], default: 'open', index: true },
}, { timestamps: true });

JobSchema.index({ status: 1, createdAt: -1 });
JobSchema.index({ skills: 1 });

module.exports = mongoose.model('Job', JobSchema);

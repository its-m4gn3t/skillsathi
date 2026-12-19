const mongoose = require('mongoose');

const JobApplicationSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.ObjectId, ref: 'Job', required: true, index: true },
  applicant: { type: mongoose.Schema.ObjectId, ref: 'User', required: true, index: true },
  note: { type: String, trim: true, maxlength: 1000, default: '' },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending',
  },
}, { timestamps: true });

JobApplicationSchema.index({ job: 1, applicant: 1 }, { unique: true });

module.exports = mongoose.model('JobApplication', JobApplicationSchema);

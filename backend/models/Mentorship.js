const mongoose = require('mongoose');

const MentorshipSchema = new mongoose.Schema({
  guru: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  shishya: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
}, { timestamps: true });

MentorshipSchema.index({ guru: 1, shishya: 1 }, { unique: true });

module.exports = mongoose.model('Mentorship', MentorshipSchema);

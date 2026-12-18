const mongoose = require('mongoose');

const QASubmissionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true },
  contentHash: { type: String, required: true },
  tags: { type: [String], default: [] },
  status: { type: String, enum: ['published', 'removed'], default: 'published' },
  rewardPoints: { type: Number, default: 0 },
  rewardTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'PointTransaction' },
}, { timestamps: true });

QASubmissionSchema.index({ user: 1, contentHash: 1 }, { unique: true });
QASubmissionSchema.index({ user: 1, createdAt: -1 });
QASubmissionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('QASubmission', QASubmissionSchema);

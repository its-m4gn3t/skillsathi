const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, trim: true, maxlength: 500 },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const ProjectShowcaseSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  challenge: { type: mongoose.Schema.Types.ObjectId, ref: 'Challenge' },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  techStack: { type: [String], default: [] },
  repoUrl: { type: String, trim: true },
  demoUrl: { type: String, trim: true },
  imageUrl: { type: String, trim: true },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: { type: [CommentSchema], default: [] },
  status: { type: String, enum: ['published', 'hidden'], default: 'published' },
}, { timestamps: true });

ProjectShowcaseSchema.index({ createdAt: -1 });

module.exports = mongoose.model('ProjectShowcase', ProjectShowcaseSchema);

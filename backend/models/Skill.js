const mongoose = require('mongoose');

const SkillSchema = new mongoose.Schema({
  guru: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  tags: [String],
  hourlyRate: { type: Number, required: true },
  mode: { type: String, enum: ['Online', 'Offline'], default: 'Online' },
  media: [{ type: String }],
  location: {
    type: {
      type: String,
      enum: ['Point'],
    },
    coordinates: {
      type: [Number],
    },
    address: String,
  },
  averageRating: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'flagged'], default: 'active' },
  language: { type: String, default: 'English' },
  sessionTypes: { type: [String], default: [] },
}, { timestamps: true });

SkillSchema.index({ location: '2dsphere' });
SkillSchema.index({ title: 'text', description: 'text', tags: 'text' }, { language_override: 'textLanguage' });
SkillSchema.index({ averageRating: -1 });
SkillSchema.index({ hourlyRate: 1 });

module.exports = mongoose.model('Skill', SkillSchema);

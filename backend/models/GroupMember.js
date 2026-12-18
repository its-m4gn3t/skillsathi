const mongoose = require('mongoose');

const GroupMemberSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'GroupRoom', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['member', 'admin'], default: 'member' },
  mutedUntil: { type: Date },
}, { timestamps: true });

GroupMemberSchema.index({ room: 1, user: 1 }, { unique: true });
GroupMemberSchema.index({ user: 1 });

module.exports = mongoose.model('GroupMember', GroupMemberSchema);

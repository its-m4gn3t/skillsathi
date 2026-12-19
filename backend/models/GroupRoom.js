const mongoose = require('mongoose');

const GroupRoomSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  admin_guru_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  topic: { type: String, trim: true },
  pinnedMessage: { type: String, trim: true },
  status: { type: String, enum: ['active', 'closed'], default: 'active' },
  closedAt: { type: Date },
}, { timestamps: true });

GroupRoomSchema.index({ admin_guru_id: 1 });
GroupRoomSchema.index({ status: 1 });

module.exports = mongoose.model('GroupRoom', GroupRoomSchema);

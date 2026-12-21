const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  body: { type: String, trim: true },
  targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  read: { type: Boolean, default: false },
  type: { type: String, default: 'info' },
}, { timestamps: true });

NotificationSchema.index({ targetUser: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);

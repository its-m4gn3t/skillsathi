const Notification = require('../models/Notification');

exports.getMyNotifications = async (req, res, next) => {
  try {
    const items = await Notification.find({
      $or: [{ targetUser: req.user._id }, { targetUser: null }],
    }).sort({ createdAt: -1 }).limit(50).lean();
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { _id: req.params.id, $or: [{ targetUser: req.user._id }, { targetUser: null }] },
      { $set: { read: true } }
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
};

exports.sendNotification = async (req, res, next) => {
  try {
    const { title, body, targetUserId, type } = req.body || {};
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'title is required' });
    }
    const doc = await Notification.create({
      title: title.trim(),
      body: (body || '').trim(),
      targetUser: targetUserId || null,
      type: type || 'info',
    });
    return res.status(201).json({ notification: doc });
  } catch (err) {
    return next(err);
  }
};

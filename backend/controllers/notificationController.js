const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const initializeSocket = require('../utils/socket');

const ROLE_AUDIENCE = { Guru: 'Gurus', Shishya: 'Shishyas' };

// A user can see notifications addressed to them plus broadcasts for everyone
// or for their role. Older broadcasts have no audience field, so include them.
const visibilityFilter = (user) => {
  const audience = ROLE_AUDIENCE[user.role];
  const audienceValues = ['all', null];
  if (audience) audienceValues.push(audience);
  return {
    $or: [
      { targetUser: user._id },
      { targetUser: null, audience: { $in: audienceValues } },
      { targetUser: null, audience: { $exists: false } },
    ],
  };
};

exports.getMyNotifications = async (req, res, next) => {
  try {
    const items = await Notification.find(visibilityFilter(req.user))
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
};

exports.getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      ...visibilityFilter(req.user),
      read: { $ne: true },
    });
    return res.json({ count });
  } catch (err) {
    return next(err);
  }
};

exports.markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { ...visibilityFilter(req.user), read: { $ne: true } },
      { $set: { read: true } }
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { _id: req.params.id, ...visibilityFilter(req.user) },
      { $set: { read: true } }
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
};

exports.sendNotification = async (req, res, next) => {
  try {
    const { title, body, targetUserId, type, audience: rawAudience, link: rawLink } = req.body || {};
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'title is required' });
    }
    if (title.trim().length > 120) {
      return res.status(400).json({ message: 'title must be 120 characters or less' });
    }
    if ((body || '').length > 1000) {
      return res.status(400).json({ message: 'body must be 1000 characters or less' });
    }
    if (targetUserId && !mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ message: 'targetUserId is invalid' });
    }

    const audience = ['Gurus', 'Shishyas'].includes(rawAudience) ? rawAudience : 'all';

    let link = '';
    if (typeof rawLink === 'string' && rawLink.trim()) {
      const candidate = rawLink.trim();
      const isSafeRelative = candidate.startsWith('/') && !candidate.startsWith('//');
      const isSafeHttp = /^https?:\/\/[^\s]+$/i.test(candidate);
      if (!isSafeRelative && !isSafeHttp) {
        return res.status(400).json({ message: 'link must be a relative path or http(s) URL' });
      }
      link = candidate.slice(0, 300);
    }

    const doc = await Notification.create({
      title: title.trim(),
      body: (body || '').trim(),
      targetUser: targetUserId || null,
      audience: targetUserId ? 'all' : audience,
      link,
      type: type || 'info',
    });

    const io = initializeSocket.getIO();
    if (io) {
      const payload = doc.toObject();
      if (doc.targetUser) {
        io.to(`user:${doc.targetUser}`).emit('notification:new', payload);
      } else {
        io.emit('notification:new', payload);
      }
    }

    return res.status(201).json({ notification: doc });
  } catch (err) {
    return next(err);
  }
};

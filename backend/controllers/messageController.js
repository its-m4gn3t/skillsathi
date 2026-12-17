const mongoose = require('mongoose');
const Message = require('../models/Message');
const Booking = require('../models/Booking');
const User = require('../models/User');
const initializeSocket = require('../utils/socket');
const { CHAT_STATUSES, CALLABLE_STATUSES, findSharedBooking } = require('../utils/chatAccess');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getThreads = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const bookings = await Booking.find({
      $or: [{ shishya: userId }, { guru: userId }],
      status: { $in: CHAT_STATUSES },
    }).sort({ createdAt: -1 }).lean();

    const metaMap = new Map();
    bookings.forEach((booking) => {
      const shishyaId = String(booking.shishya);
      const guruId = String(booking.guru);
      const otherId = shishyaId === String(userId) ? guruId : shishyaId;
      if (!otherId || otherId === String(userId)) return;
      const callable = CALLABLE_STATUSES.includes(booking.status);
      const meta = metaMap.get(otherId) || { bookingId: null, canCall: false };
      if (callable) {
        meta.canCall = true;
        if (!meta.bookingId) meta.bookingId = booking._id;
      }
      metaMap.set(otherId, meta);
    });

    const contactIds = Array.from(metaMap.keys());
    if (contactIds.length === 0) {
      return res.status(200).json({ threads: [] });
    }

    const users = await User.find({ _id: { $in: contactIds } })
      .select('name avatar role online lastSeenAt')
      .lean();
    const userMap = new Map(users.map((user) => [String(user._id), user]));

    const messages = await Message.find({
      $or: [
        { sender: userId, receiver: { $in: contactIds } },
        { receiver: userId, sender: { $in: contactIds } },
      ],
    }).sort({ createdAt: -1 }).lean();

    const lastMessageMap = new Map();
    const unreadMap = new Map();
    messages.forEach((message) => {
      const isIncoming = String(message.receiver) === String(userId);
      const otherId = isIncoming ? String(message.sender) : String(message.receiver);
      if (!lastMessageMap.has(otherId)) lastMessageMap.set(otherId, message);
      if (isIncoming && !message.read) {
        unreadMap.set(otherId, (unreadMap.get(otherId) || 0) + 1);
      }
    });

    const threads = contactIds
      .map((otherId) => {
        const contact = userMap.get(otherId);
        if (!contact) return null;
        const meta = metaMap.get(otherId) || {};
        const last = lastMessageMap.get(otherId) || null;
        return {
          user: {
            _id: contact._id,
            name: contact.name,
            avatar: contact.avatar,
            role: contact.role,
            online: !!contact.online,
            lastSeenAt: contact.lastSeenAt,
          },
          lastMessage: last
            ? {
              _id: last._id,
              content: last.content,
              messageType: last.messageType || 'text',
              createdAt: last.createdAt,
              sender: last.sender,
            }
            : null,
          unreadCount: unreadMap.get(otherId) || 0,
          bookingId: meta.bookingId || null,
          canCall: !!meta.canCall,
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        const aTime = new Date(a.lastMessage?.createdAt || 0).getTime();
        const bTime = new Date(b.lastMessage?.createdAt || 0).getTime();
        return bTime - aTime;
      });

    return res.status(200).json({ threads });
  } catch (error) {
    return next(error);
  }
};

const getMessages = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!isValidId(userId) || String(userId) === String(req.user._id)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }

    const shared = await findSharedBooking(req.user._id, userId);
    if (!shared) {
      return res.status(403).json({ message: 'Chat unlocks after you share a booking' });
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 30, 1), 100);
    const filter = {
      $or: [
        { sender: req.user._id, receiver: userId },
        { sender: userId, receiver: req.user._id },
      ],
    };
    if (req.query.before) {
      const before = new Date(req.query.before);
      if (!Number.isNaN(before.getTime())) {
        filter.createdAt = { $lt: before };
      }
    }

    const docs = await Message.find(filter).sort({ createdAt: -1 }).limit(limit + 1);
    const hasMore = docs.length > limit;
    const messages = docs.slice(0, limit).reverse();

    return res.status(200).json({ messages, hasMore });
  } catch (error) {
    return next(error);
  }
};

const markRead = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!isValidId(userId)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }
    const result = await Message.updateMany(
      { sender: userId, receiver: req.user._id, read: false },
      { $set: { read: true } }
    );
    const io = initializeSocket.getIO();
    if (io) {
      io.to(`user:${userId}`).emit('messages_read', { by: String(req.user._id) });
    }
    return res.status(200).json({ updated: result.modifiedCount ?? result.nModified ?? 0 });
  } catch (error) {
    return next(error);
  }
};

const sendMessageRest = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const content = String(req.body?.content || '').trim();
    if (!isValidId(userId) || String(userId) === String(req.user._id)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }
    if (!content) return res.status(400).json({ message: 'Message content is required' });
    if (content.length > 2000) return res.status(400).json({ message: 'Message is too long' });

    const shared = await findSharedBooking(req.user._id, userId);
    if (!shared) {
      return res.status(403).json({ message: 'Chat unlocks after you share a booking' });
    }

    const message = await Message.create({
      sender: req.user._id,
      receiver: userId,
      content,
    });

    const io = initializeSocket.getIO();
    if (io) {
      io.to(`user:${userId}`).emit('new_message', message);
      io.to(`user:${req.user._id}`).emit('new_message', message);
    }

    return res.status(201).json({ message });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getThreads,
  getMessages,
  markRead,
  sendMessageRest,
};

const mongoose = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const initializeSocket = require('../utils/socket');
const { creditWallet, getOrCreateWallet } = require('../utils/wallet');
const { logAudit } = require('../utils/audit');

const MAX_MESSAGE_LENGTH = 2000;
const MAX_POINTS_PER_LOAD = 1000000;

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const emitMessage = (message) => {
  const io = initializeSocket.getIO();
  if (!io) return;
  io.to(`user:${message.receiver}`).emit('new_message', message);
  io.to(`user:${message.sender}`).emit('new_message', message);
};

const getPrimaryAdmin = async () => {
  const admin = await User.findOne({ role: 'Admin', status: 'active' })
    .sort({ createdAt: 1 })
    .select('_id name avatar role')
    .lean();
  if (admin) return admin;
  return User.findOne({ role: 'Admin' })
    .sort({ createdAt: 1 })
    .select('_id name avatar role')
    .lean();
};

const getAdminIds = async () => {
  const admins = await User.find({ role: 'Admin' }).select('_id').lean();
  return admins.map((admin) => admin._id);
};

const getMyChat = async (req, res, next) => {
  try {
    const admin = await getPrimaryAdmin();
    if (!admin) {
      return res.status(503).json({ message: 'No admin is available right now. Please try again later.' });
    }
    const userId = req.user._id;
    const messages = await Message.find({
      $or: [
        { sender: userId, receiver: admin._id },
        { sender: admin._id, receiver: userId },
      ],
    }).sort({ createdAt: 1 }).limit(300).lean();

    await Message.updateMany(
      { sender: admin._id, receiver: userId, read: false },
      { $set: { read: true } }
    );

    return res.json({
      admin: { _id: admin._id, name: admin.name || 'Admin', avatar: admin.avatar },
      messages,
    });
  } catch (error) {
    return next(error);
  }
};

const sendMyMessage = async (req, res, next) => {
  try {
    const content = String(req.body?.content || '').trim();
    if (!content) return res.status(400).json({ message: 'Message content is required' });
    if (content.length > MAX_MESSAGE_LENGTH) return res.status(400).json({ message: 'Message is too long' });

    const admin = await getPrimaryAdmin();
    if (!admin) {
      return res.status(503).json({ message: 'No admin is available right now. Please try again later.' });
    }

    const message = await Message.create({
      sender: req.user._id,
      receiver: admin._id,
      content,
    });
    emitMessage(message);
    return res.status(201).json({ message });
  } catch (error) {
    return next(error);
  }
};

const listThreads = async (req, res, next) => {
  try {
    const adminIds = await getAdminIds();
    if (!adminIds.length) return res.json({ threads: [] });

    const messages = await Message.find({
      $or: [
        { sender: { $in: adminIds } },
        { receiver: { $in: adminIds } },
      ],
    }).sort({ createdAt: -1 }).limit(2000).lean();

    const adminIdSet = new Set(adminIds.map((id) => String(id)));
    const threadMap = new Map();

    messages.forEach((message) => {
      const senderId = String(message.sender);
      const receiverId = String(message.receiver);
      const otherId = adminIdSet.has(senderId) ? receiverId : senderId;
      if (!otherId || adminIdSet.has(otherId)) return;
      let entry = threadMap.get(otherId);
      if (!entry) {
        entry = {
          lastMessage: message,
          unreadCount: 0,
        };
        threadMap.set(otherId, entry);
      }
      if (senderId === otherId && adminIdSet.has(receiverId) && !message.read) {
        entry.unreadCount += 1;
      }
    });

    const userIds = Array.from(threadMap.keys()).filter(isValidId);
    if (!userIds.length) return res.json({ threads: [] });

    const [users, wallets] = await Promise.all([
      User.find({ _id: { $in: userIds } }).select('name email role avatar online lastSeenAt').lean(),
      Wallet.find({ user: { $in: userIds } }).select('user balancePoints').lean(),
    ]);
    const userMap = new Map(users.map((user) => [String(user._id), user]));
    const walletMap = new Map(wallets.map((wallet) => [String(wallet.user), Number(wallet.balancePoints) || 0]));

    const threads = Array.from(threadMap.entries())
      .map(([userId, entry]) => {
        const user = userMap.get(userId);
        if (!user) return null;
        return {
          user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
            online: !!user.online,
            lastSeenAt: user.lastSeenAt,
          },
          balancePoints: walletMap.get(userId) || 0,
          unreadCount: entry.unreadCount,
          lastMessage: {
            _id: entry.lastMessage._id,
            content: entry.lastMessage.content,
            createdAt: entry.lastMessage.createdAt,
            sender: entry.lastMessage.sender,
          },
        };
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime());

    return res.json({ threads });
  } catch (error) {
    return next(error);
  }
};

const getThread = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!isValidId(userId)) return res.status(400).json({ message: 'Invalid user id' });

    const user = await User.findById(userId)
      .select('name email role avatar online lastSeenAt status')
      .lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    const adminIds = await getAdminIds();
    const messages = await Message.find({
      $or: [
        { sender: userId, receiver: { $in: adminIds } },
        { sender: { $in: adminIds }, receiver: userId },
      ],
    }).sort({ createdAt: 1 }).limit(300).lean();

    await Message.updateMany(
      { sender: userId, receiver: { $in: adminIds }, read: false },
      { $set: { read: true } }
    );

    const wallet = await getOrCreateWallet(userId);

    return res.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        online: !!user.online,
        lastSeenAt: user.lastSeenAt,
      },
      balancePoints: Number(wallet.balancePoints) || 0,
      messages,
    });
  } catch (error) {
    return next(error);
  }
};

const sendAdminReply = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!isValidId(userId)) return res.status(400).json({ message: 'Invalid user id' });

    const content = String(req.body?.content || '').trim();
    if (!content) return res.status(400).json({ message: 'Message content is required' });
    if (content.length > MAX_MESSAGE_LENGTH) return res.status(400).json({ message: 'Message is too long' });

    const user = await User.findById(userId).select('_id');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const message = await Message.create({
      sender: req.user._id,
      receiver: user._id,
      content,
    });
    emitMessage(message);
    return res.status(201).json({ message });
  } catch (error) {
    return next(error);
  }
};

const loadPoints = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!isValidId(userId)) return res.status(400).json({ message: 'Invalid user id' });

    const points = Number(req.body?.points);
    if (!Number.isInteger(points) || points <= 0) {
      return res.status(400).json({ message: 'Points must be a positive whole number' });
    }
    if (points > MAX_POINTS_PER_LOAD) {
      return res.status(400).json({ message: `Points cannot be more than ${MAX_POINTS_PER_LOAD}` });
    }
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : '';

    const user = await User.findById(userId).select('_id name email');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const description = note ? `Points loaded by admin: ${note}` : 'Points loaded by admin';
    const result = await creditWallet({
      userId: user._id,
      points,
      type: 'topup',
      description,
      refType: 'admin_topup',
      refId: req.user._id,
    });

    const content = `Loaded ${points.toLocaleString('en-IN')} points to your wallet.${note ? ` Note: ${note}` : ''}`;
    const message = await Message.create({
      sender: req.user._id,
      receiver: user._id,
      content,
      meta: { type: 'points_loaded', points },
    });
    emitMessage(message);

    await logAudit({
      req,
      action: 'wallet.topup',
      targetType: 'User',
      targetId: user._id,
      meta: { points, note, via: 'support_chat' },
    });

    return res.status(201).json({
      wallet: result.wallet,
      balancePoints: Number(result.wallet?.balancePoints) || 0,
      transaction: result.transaction,
      message,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyChat,
  sendMyMessage,
  listThreads,
  getThread,
  sendAdminReply,
  loadPoints,
};

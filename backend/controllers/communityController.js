const mongoose = require('mongoose');
const FreeClass = require('../models/FreeClass');
const Challenge = require('../models/Challenge');
const ProjectShowcase = require('../models/ProjectShowcase');
const FriendRequest = require('../models/FriendRequest');
const GroupRoom = require('../models/GroupRoom');
const GroupMember = require('../models/GroupMember');
const User = require('../models/User');

const roleOf = (user) => String((user && user.role) || '').toLowerCase();
const isSishya = (user) => ['shishya', 'sishya'].includes(roleOf(user));
const isGuru = (user) => roleOf(user) === 'guru';
const isAdmin = (user) => roleOf(user) === 'admin';

const respondError = (res, error) => {
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) console.error('Community error:', error);
  const body = { message: error.message || 'Server error' };
  if (typeof error.code === 'string') body.code = error.code;
  return res.status(statusCode).json(body);
};

/* ---------- Free classes ---------- */
const listFreeClasses = async (req, res) => {
  try {
    const items = await FreeClass.find({ status: { $in: ['scheduled', 'live'] } })
      .sort({ startsAt: 1 })
      .limit(50)
      .populate('guru', 'name avatar kyc_status role');
    return res.json({ items });
  } catch (error) {
    return respondError(res, error);
  }
};

const createFreeClass = async (req, res) => {
  try {
    if (!isGuru(req.user)) {
      return res.status(403).json({ message: 'Only Gurus can host free classes', code: 'FORBIDDEN_ROLE' });
    }
    if (req.user.kyc_status !== 'verified') {
      return res.status(403).json({ message: 'KYC verification required to host classes', code: 'KYC_REQUIRED' });
    }
    const { title, description, skill, startsAt, durationMinutes, meetingUrl, capacity, tags } = req.body || {};
    if (!title || !description || !startsAt) {
      return res.status(400).json({ message: 'title, description and startsAt are required', code: 'VALIDATION_ERROR' });
    }
    const freeClass = await FreeClass.create({
      title,
      description,
      guru: req.user._id,
      skill: skill || undefined,
      startsAt: new Date(startsAt),
      durationMinutes,
      meetingUrl,
      capacity,
      tags: Array.isArray(tags) ? tags : [],
    });
    return res.status(201).json({ freeClass });
  } catch (error) {
    return respondError(res, error);
  }
};

const joinFreeClass = async (req, res) => {
  try {
    const freeClass = await FreeClass.findById(req.params.id);
    if (!freeClass) return res.status(404).json({ message: 'Class not found', code: 'NOT_FOUND' });
    if (freeClass.attendees.length >= freeClass.capacity && !freeClass.attendees.some((id) => String(id) === String(req.user._id))) {
      return res.status(409).json({ message: 'Class is full', code: 'CLASS_FULL' });
    }
    if (!freeClass.attendees.some((id) => String(id) === String(req.user._id))) {
      freeClass.attendees.push(req.user._id);
      await freeClass.save();
    }
    return res.json({ freeClass });
  } catch (error) {
    return respondError(res, error);
  }
};

/* ---------- Challenges ---------- */
const listChallenges = async (req, res) => {
  try {
    const items = await Challenge.find({ status: 'active' }).sort({ createdAt: -1 }).limit(50);
    return res.json({ items });
  } catch (error) {
    return respondError(res, error);
  }
};

const createChallenge = async (req, res) => {
  try {
    if (!isGuru(req.user) && !isAdmin(req.user)) {
      return res.status(403).json({ message: 'Only Gurus or Admins can create challenges', code: 'FORBIDDEN_ROLE' });
    }
    const { title, description, difficulty, tags, startAt, endAt } = req.body || {};
    if (!title || !description) {
      return res.status(400).json({ message: 'title and description are required', code: 'VALIDATION_ERROR' });
    }
    const challenge = await Challenge.create({
      title,
      description,
      difficulty,
      tags: Array.isArray(tags) ? tags : [],
      startAt: startAt ? new Date(startAt) : undefined,
      endAt: endAt ? new Date(endAt) : undefined,
      createdBy: req.user._id,
    });
    return res.status(201).json({ challenge });
  } catch (error) {
    return respondError(res, error);
  }
};

/* ---------- Project showcase ---------- */
const listShowcase = async (req, res) => {
  try {
    const items = await ProjectShowcase.find({ status: 'published' })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('user', 'name avatar role')
      .populate('challenge', 'title');
    return res.json({ items });
  } catch (error) {
    return respondError(res, error);
  }
};

const createShowcase = async (req, res) => {
  try {
    const { title, description, techStack, repoUrl, demoUrl, imageUrl, challenge } = req.body || {};
    if (!title || !description) {
      return res.status(400).json({ message: 'title and description are required', code: 'VALIDATION_ERROR' });
    }
    const project = await ProjectShowcase.create({
      user: req.user._id,
      challenge: challenge || undefined,
      title,
      description,
      techStack: Array.isArray(techStack) ? techStack : [],
      repoUrl,
      demoUrl,
      imageUrl,
    });
    return res.status(201).json({ project });
  } catch (error) {
    return respondError(res, error);
  }
};

const toggleShowcaseLike = async (req, res) => {
  try {
    const project = await ProjectShowcase.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found', code: 'NOT_FOUND' });
    const index = project.likes.findIndex((id) => String(id) === String(req.user._id));
    if (index >= 0) project.likes.splice(index, 1);
    else project.likes.push(req.user._id);
    await project.save();
    return res.json({ project });
  } catch (error) {
    return respondError(res, error);
  }
};

const addShowcaseComment = async (req, res) => {
  try {
    const content = String((req.body && req.body.content) || '').trim();
    if (!content) return res.status(400).json({ message: 'Comment is required', code: 'VALIDATION_ERROR' });
    const project = await ProjectShowcase.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found', code: 'NOT_FOUND' });
    project.comments.push({ user: req.user._id, content });
    await project.save();
    return res.status(201).json({ project });
  } catch (error) {
    return respondError(res, error);
  }
};

/* ---------- Friends (sishya only) ---------- */
const requestFriend = async (req, res) => {
  try {
    if (!isSishya(req.user)) {
      return res.status(403).json({ message: 'Friend requests are sishya-only', code: 'FRIENDS_SISHYA_ONLY' });
    }
    const { to } = req.body || {};
    if (!to) return res.status(400).json({ message: 'Recipient is required', code: 'VALIDATION_ERROR' });
    if (String(to) === String(req.user._id)) {
      return res.status(400).json({ message: 'Cannot add yourself', code: 'VALIDATION_ERROR' });
    }
    const lookup = mongoose.Types.ObjectId.isValid(String(to)) && /^[a-fA-F0-9]{24}$/.test(String(to))
      ? { _id: to }
      : { email: String(to).trim().toLowerCase() };
    const recipient = await User.findOne(lookup).select('_id role status');
    if (!recipient) return res.status(404).json({ message: 'Recipient not found', code: 'NOT_FOUND' });
    if (!isSishya(recipient)) {
      return res.status(403).json({ message: 'Friend requests are sishya-only', code: 'FRIENDS_SISHYA_ONLY' });
    }
    const existing = await FriendRequest.findOne({
      $or: [
        { from: req.user._id, to: recipient._id },
        { from: recipient._id, to: req.user._id },
      ],
    });
    if (existing) {
      return res.status(409).json({ message: 'Friend request already exists', code: 'FRIEND_REQUEST_EXISTS' });
    }
    const friendRequest = await FriendRequest.create({ from: req.user._id, to: recipient._id });
    return res.status(201).json({ friendRequest });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(409).json({ message: 'Friend request already exists', code: 'FRIEND_REQUEST_EXISTS' });
    }
    return respondError(res, error);
  }
};

const respondFriend = async (req, res) => {
  try {
    if (!isSishya(req.user)) {
      return res.status(403).json({ message: 'Friend requests are sishya-only', code: 'FRIENDS_SISHYA_ONLY' });
    }
    const { requestId, action } = req.body || {};
    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'action must be accept or reject', code: 'VALIDATION_ERROR' });
    }
    const friendRequest = await FriendRequest.findById(requestId);
    if (!friendRequest) return res.status(404).json({ message: 'Request not found', code: 'NOT_FOUND' });
    if (String(friendRequest.to) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not your friend request', code: 'FORBIDDEN' });
    }
    friendRequest.status = action === 'accept' ? 'accepted' : 'rejected';
    await friendRequest.save();
    return res.json({ friendRequest });
  } catch (error) {
    return respondError(res, error);
  }
};

const listFriends = async (req, res) => {
  try {
    const userId = req.user._id;
    const items = await FriendRequest.find({
      $or: [{ from: userId }, { to: userId }],
      status: { $in: ['pending', 'accepted'] },
    })
      .sort({ createdAt: -1 })
      .populate('from', 'name avatar role')
      .populate('to', 'name avatar role');
    const friends = items.filter((r) => r.status === 'accepted');
    const incoming = items.filter((r) => r.status === 'pending' && String(r.to && r.to._id ? r.to._id : r.to) === String(userId));
    const outgoing = items.filter((r) => r.status === 'pending' && String(r.from && r.from._id ? r.from._id : r.from) === String(userId));
    return res.json({ friends, incoming, outgoing });
  } catch (error) {
    return respondError(res, error);
  }
};

/* ---------- Group chatrooms ---------- */
const listGroups = async (req, res) => {
  try {
    const items = await GroupRoom.find({ status: 'active' })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('admin_guru_id', 'name avatar role');
    const rooms = await Promise.all(
      items.map(async (room) => {
        const memberCount = await GroupMember.countDocuments({ room: room._id });
        return { ...room.toObject(), memberCount };
      })
    );
    return res.json({ items: rooms });
  } catch (error) {
    return respondError(res, error);
  }
};

const createGroup = async (req, res) => {
  try {
    const { name, description, topic } = req.body || {};
    if (!name) return res.status(400).json({ message: 'Room name is required', code: 'VALIDATION_ERROR' });
    const adminId = (req.body && req.body.admin_guru_id) || req.user._id;
    const admin = await User.findById(adminId).select('_id role');
    if (!admin || !isGuru(admin)) {
      return res.status(403).json({ message: 'Every group room needs a valid Guru admin', code: 'ADMIN_GURU_REQUIRED' });
    }
    const room = await GroupRoom.create({
      name,
      description,
      topic,
      admin_guru_id: admin._id,
    });
    await GroupMember.create({ room: room._id, user: admin._id, role: 'admin' });
    return res.status(201).json({ room });
  } catch (error) {
    return respondError(res, error);
  }
};

const joinGroup = async (req, res) => {
  try {
    const room = await GroupRoom.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found', code: 'NOT_FOUND' });
    if (room.status === 'closed') {
      return res.status(409).json({ message: 'Room is closed', code: 'ROOM_CLOSED' });
    }
    const existing = await GroupMember.findOne({ room: room._id, user: req.user._id });
    if (existing) return res.json({ member: existing });
    const member = await GroupMember.create({ room: room._id, user: req.user._id, role: 'member' });
    return res.status(201).json({ member });
  } catch (error) {
    return respondError(res, error);
  }
};

const moderateGroup = async (req, res) => {
  try {
    const room = await GroupRoom.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found', code: 'NOT_FOUND' });
    const allowed = isAdmin(req.user) || String(room.admin_guru_id) === String(req.user._id);
    if (!allowed) {
      return res.status(403).json({ message: 'Only the room Guru admin or platform admin can moderate', code: 'FORBIDDEN_MODERATION' });
    }
    const { action, userId, message, durationMinutes } = req.body || {};
    if (!['pin', 'mute', 'remove', 'close'].includes(action)) {
      return res.status(400).json({ message: 'Invalid moderation action', code: 'VALIDATION_ERROR' });
    }
    if (action === 'pin') {
      room.pinnedMessage = message || '';
      await room.save();
      return res.json({ room });
    }
    if (action === 'close') {
      room.status = 'closed';
      room.closedAt = new Date();
      await room.save();
      return res.json({ room });
    }
    if (!userId) return res.status(400).json({ message: 'userId is required', code: 'VALIDATION_ERROR' });
    const member = await GroupMember.findOne({ room: room._id, user: userId });
    if (!member) return res.status(404).json({ message: 'Member not found', code: 'NOT_FOUND' });
    if (action === 'mute') {
      const minutes = Math.max(parseInt(durationMinutes, 10) || 30, 1);
      member.mutedUntil = new Date(Date.now() + minutes * 60 * 1000);
      await member.save();
      return res.json({ member });
    }
    await GroupMember.deleteOne({ _id: member._id });
    return res.json({ removed: true, userId });
  } catch (error) {
    return respondError(res, error);
  }
};

module.exports = {
  listFreeClasses,
  createFreeClass,
  joinFreeClass,
  listChallenges,
  createChallenge,
  listShowcase,
  createShowcase,
  toggleShowcaseLike,
  addShowcaseComment,
  requestFriend,
  respondFriend,
  listFriends,
  listGroups,
  createGroup,
  joinGroup,
  moderateGroup,
};

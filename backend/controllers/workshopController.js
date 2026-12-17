const mongoose = require('mongoose');
const Workshop = require('../models/Workshop');
const User = require('../models/User');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const populateWorkshop = (query) => query
  .populate('guru', 'name avatar')
  .populate('skill', 'title hourlyRate mode');

const parseList = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return String(value).split(',').map((item) => item.trim()).filter(Boolean);
};

const normalizePayload = (body) => {
  const payload = {};
  const fields = ['title', 'description', 'dateTime', 'durationMinutes', 'seatLimit', 'price', 'mode', 'location', 'meetingLink', 'liveLink', 'videoUrl', 'skill'];
  fields.forEach((field) => {
    if (body[field] !== undefined) payload[field] = body[field];
  });
  if (payload.durationMinutes !== undefined) payload.durationMinutes = Number(payload.durationMinutes);
  if (payload.seatLimit !== undefined) payload.seatLimit = Number(payload.seatLimit);
  if (payload.price !== undefined) payload.price = Number(payload.price);
  if (body.capacity !== undefined && payload.seatLimit === undefined) payload.seatLimit = Number(body.capacity);
  if (body.tags !== undefined) payload.tags = parseList(body.tags);
  if (payload.mode !== undefined) payload.mode = payload.mode === 'Offline' ? 'Offline' : 'Online';
  if (payload.skill === '') delete payload.skill;
  return payload;
};

exports.getAllWorkshops = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
    const q = String(req.query.q || '').trim();
    const filter = {};

    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { tags: regex }];
    }
    if (req.query.skill && mongoose.Types.ObjectId.isValid(req.query.skill)) {
      filter.skill = req.query.skill;
    }

    const [total, workshops] = await Promise.all([
      Workshop.countDocuments(filter),
      populateWorkshop(Workshop.find(filter))
        .sort({ dateTime: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    return res.status(200).json({
      workshops,
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    });
  } catch (error) {
    return next(error);
  }
};

exports.getMyWorkshops = async (req, res, next) => {
  try {
    const workshops = await populateWorkshop(Workshop.find({ guru: req.user._id })).sort({ dateTime: 1 });
    return res.status(200).json({ workshops });
  } catch (error) {
    return next(error);
  }
};

exports.getWorkshopById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Workshop not found' });
    }
    const workshop = await populateWorkshop(Workshop.findById(req.params.id));
    if (!workshop) return res.status(404).json({ message: 'Workshop not found' });
    return res.status(200).json({ workshop });
  } catch (error) {
    return next(error);
  }
};

exports.createWorkshop = async (req, res, next) => {
  try {
    const payload = normalizePayload(req.body || {});
    if (!payload.title || !payload.description || !payload.dateTime || !payload.durationMinutes || !payload.seatLimit) {
      return res.status(400).json({ message: 'title, description, dateTime, durationMinutes and seatLimit are required' });
    }
    const workshop = await Workshop.create({ ...payload, guru: req.user._id });
    await workshop.populate([
      { path: 'guru', select: 'name avatar' },
      { path: 'skill', select: 'title hourlyRate mode' },
    ]);
    return res.status(201).json({ workshop });
  } catch (error) {
    return next(error);
  }
};

exports.updateWorkshop = async (req, res, next) => {
  try {
    const workshop = await Workshop.findById(req.params.id);
    if (!workshop) return res.status(404).json({ message: 'Workshop not found' });
    if (String(workshop.guru) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to edit this workshop' });
    }
    Object.assign(workshop, normalizePayload(req.body || {}));
    await workshop.save();
    await workshop.populate([
      { path: 'guru', select: 'name avatar' },
      { path: 'skill', select: 'title hourlyRate mode' },
    ]);
    return res.status(200).json({ workshop });
  } catch (error) {
    return next(error);
  }
};

exports.deleteWorkshop = async (req, res, next) => {
  try {
    const workshop = await Workshop.findById(req.params.id);
    if (!workshop) return res.status(404).json({ message: 'Workshop not found' });
    if (String(workshop.guru) !== String(req.user._id) && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Not authorized to delete this workshop' });
    }
    await workshop.deleteOne();
    return res.status(200).json({ message: 'Workshop removed' });
  } catch (error) {
    return next(error);
  }
};

exports.joinWorkshop = async (req, res, next) => {
  try {
    const workshop = await Workshop.findById(req.params.id);
    if (!workshop) return res.status(404).json({ message: 'Workshop not found' });
    if (String(workshop.guru) === String(req.user._id)) {
      return res.status(400).json({ message: 'Gurus cannot join their own workshop' });
    }
    if ((workshop.participants || []).some((id) => String(id) === String(req.user._id))) {
      return res.status(400).json({ message: 'You have already joined this workshop' });
    }
    if (workshop.seatsBooked >= workshop.seatLimit) {
      return res.status(400).json({ message: 'Workshop is full' });
    }

    workshop.participants = [...(workshop.participants || []), req.user._id];
    workshop.seatsBooked += 1;
    await workshop.save();
    await workshop.populate([
      { path: 'guru', select: 'name avatar' },
      { path: 'skill', select: 'title hourlyRate mode' },
    ]);
    return res.status(200).json({ workshop });
  } catch (error) {
    return next(error);
  }
};

exports.leaveWorkshop = async (req, res, next) => {
  try {
    const workshop = await Workshop.findById(req.params.id);
    if (!workshop) return res.status(404).json({ message: 'Workshop not found' });
    const wasJoined = (workshop.participants || []).some((id) => String(id) === String(req.user._id));
    if (!wasJoined) {
      return res.status(400).json({ message: 'You are not part of this workshop' });
    }
    workshop.participants = workshop.participants.filter((id) => String(id) !== String(req.user._id));
    workshop.seatsBooked = Math.max((workshop.seatsBooked || 1) - 1, 0);
    await workshop.save();
    await workshop.populate([
      { path: 'guru', select: 'name avatar' },
      { path: 'skill', select: 'title hourlyRate mode' },
    ]);
    return res.status(200).json({ workshop });
  } catch (error) {
    return next(error);
  }
};

exports.getStudentWorkshops = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('enrolledSkills');
    if (!user?.enrolledSkills?.length) return res.status(200).json({ workshops: [] });
    const workshops = await populateWorkshop(Workshop.find({ skill: { $in: user.enrolledSkills } }));
    return res.status(200).json({ workshops });
  } catch (error) {
    return next(error);
  }
};

exports.getWorkshopsBySkill = async (req, res, next) => {
  try {
    const { skillId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(skillId)) {
      return res.status(400).json({ message: 'Invalid skill id' });
    }
    const workshops = await populateWorkshop(Workshop.find({ skill: skillId }));
    return res.status(200).json({ workshops });
  } catch (error) {
    return next(error);
  }
};

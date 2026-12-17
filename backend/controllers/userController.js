const mongoose = require('mongoose');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Skill = require('../models/Skill');
const Review = require('../models/Review');
const { buildUserPayload } = require('../utils/userPayload');

const CONTACT_BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed'];
const CALLABLE_BOOKING_STATUSES = ['Confirmed', 'Completed'];

exports.updateMe = async (req, res, next) => {
  try {
    const user = req.user;

    if (Object.prototype.hasOwnProperty.call(req.body, 'name')) {
      if (typeof req.body.name !== 'string' || !req.body.name.trim()) {
        return res.status(400).json({ message: 'Name cannot be empty' });
      }
      user.name = req.body.name.trim();
    }

    ['bio', 'avatar', 'phone'].forEach((field) => {
      if (typeof req.body[field] !== 'undefined') {
        user[field] = req.body[field];
      }
    });

    await user.save();
    const payload = await buildUserPayload(user);

    return res.status(200).json({ user: payload });
  } catch (error) {
    return next(error);
  }
};

exports.updateLocation = async (req, res, next) => {
  try {
    const lat = Number(req.body.lat);
    const lng = Number(req.body.lng);

    if (
      !Number.isFinite(lat) || !Number.isFinite(lng)
      || lat < -90 || lat > 90
      || lng < -180 || lng > 180
    ) {
      return res.status(400).json({ message: 'Valid lat and lng are required' });
    }

    const user = req.user;
    user.location = {
      type: 'Point',
      coordinates: [lng, lat],
      address: req.body.address,
    };

    await user.save();
    const payload = await buildUserPayload(user);

    return res.status(200).json({ user: payload });
  } catch (error) {
    return next(error);
  }
};

exports.getContacts = async (req, res, next) => {
  try {
    const currentUserId = req.user._id.toString();

    const bookings = await Booking.find({
      $or: [{ shishya: req.user._id }, { guru: req.user._id }],
      status: { $in: CONTACT_BOOKING_STATUSES },
    }).sort({ createdAt: -1 }).lean();

    const contactMeta = new Map();

    bookings.forEach((booking) => {
      const shishyaId = booking.shishya.toString();
      const guruId = booking.guru.toString();
      const otherId = shishyaId === currentUserId ? guruId : shishyaId;

      if (!otherId || otherId === currentUserId) return;

      const canCall = CALLABLE_BOOKING_STATUSES.includes(booking.status);
      const existing = contactMeta.get(otherId);

      if (!existing) {
        contactMeta.set(otherId, {
          bookingId: canCall ? booking._id : null,
          canCall,
        });
      } else if (canCall && !existing.canCall) {
        existing.bookingId = booking._id;
        existing.canCall = true;
      }
    });

    const users = await User.find({ _id: { $in: Array.from(contactMeta.keys()) } })
      .select('name avatar role online lastSeenAt bio')
      .lean();

    const contacts = users.map((user) => {
      const meta = contactMeta.get(user._id.toString()) || {};
      return {
        _id: user._id,
        name: user.name,
        avatar: user.avatar,
        role: user.role,
        online: !!user.online,
        lastSeenAt: user.lastSeenAt,
        bio: user.bio,
        bookingId: meta.bookingId || null,
        canCall: !!meta.canCall,
      };
    });

    return res.status(200).json({ contacts });
  } catch (error) {
    return next(error);
  }
};

exports.getUserProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = await User.findById(id)
      .select('name avatar role bio location online createdAt')
      .lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const [skills, reviews] = await Promise.all([
      Skill.find({ guru: id, status: { $ne: 'flagged' } })
        .sort({ createdAt: -1 })
        .lean(),
      Review.find({ guru: id })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('shishya', 'name avatar')
        .lean(),
    ]);

    return res.status(200).json({ user, skills, reviews });
  } catch (error) {
    return next(error);
  }
};

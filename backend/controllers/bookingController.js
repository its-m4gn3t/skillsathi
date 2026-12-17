const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Skill = require('../models/Skill');
const Subscription = require('../models/Subscription');
const Plan = require('../models/Plan');
const { getPlatformSettings } = require('../utils/settings');

const ACTIVE_STATUSES = ['Pending', 'Confirmed'];
const VALID_DURATIONS = { min: 30, max: 240 };

const resolveCommissionRate = async (guruId, settings) => {
  const baseRate = Number(settings.bookingCommissionRate);
  const subscription = await Subscription.findOne({
    user: guruId,
    status: 'active',
    expiresAt: { $gt: new Date() },
  }).sort({ expiresAt: -1 });

  if (!subscription) return baseRate;
  const plan = await Plan.findOne({ code: subscription.planCode });
  if (plan && plan.commissionRate != null && Number(plan.commissionRate) < baseRate) {
    return Number(plan.commissionRate);
  }
  return baseRate;
};

const buildQuote = (hourlyRate, durationMinutes, commissionRate) => {
  const subtotal = Number(((Number(hourlyRate) * durationMinutes) / 60).toFixed(2));
  const commissionAmount = Number((subtotal * commissionRate).toFixed(2));
  const guruEarning = Number((subtotal - commissionAmount).toFixed(2));
  return {
    hourlyRate: Number(hourlyRate),
    durationMinutes,
    subtotal,
    commissionRate,
    commissionAmount,
    guruEarning,
    totalAmount: subtotal,
  };
};

exports.getQuote = async (req, res, next) => {
  try {
    const { skillId } = req.body;
    const durationMinutes = Number(req.body.durationMinutes || 60);

    if (!mongoose.Types.ObjectId.isValid(skillId)) {
      return res.status(400).json({ message: 'Valid skillId is required' });
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < VALID_DURATIONS.min || durationMinutes > VALID_DURATIONS.max) {
      return res.status(400).json({ message: 'Duration must be between 30 and 240 minutes' });
    }

    const skill = await Skill.findById(skillId);
    if (!skill) return res.status(404).json({ message: 'Skill not found' });

    const settings = await getPlatformSettings();
    const commissionRate = await resolveCommissionRate(skill.guru, settings);
    const quote = buildQuote(skill.hourlyRate, durationMinutes, commissionRate);
    return res.status(200).json({ quote });
  } catch (error) {
    return next(error);
  }
};

exports.createBooking = async (req, res, next) => {
  try {
    const {
      skillId, startTime, durationMinutes: rawDuration, sessionType, notes,
    } = req.body;
    const durationMinutes = Number(rawDuration || 60);

    if (!mongoose.Types.ObjectId.isValid(skillId)) {
      return res.status(400).json({ message: 'Valid skillId is required' });
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < VALID_DURATIONS.min || durationMinutes > VALID_DURATIONS.max) {
      return res.status(400).json({ message: 'Duration must be between 30 and 240 minutes' });
    }

    const start = new Date(startTime);
    if (!startTime || Number.isNaN(start.getTime())) {
      return res.status(400).json({ message: 'Valid startTime is required' });
    }
    if (start.getTime() < Date.now()) {
      return res.status(400).json({ message: 'Start time cannot be in the past' });
    }

    const skill = await Skill.findById(skillId);
    if (!skill) return res.status(404).json({ message: 'Skill not found' });
    if (skill.guru.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot book your own skill' });
    }

    const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

    const overlap = await Booking.findOne({
      status: { $in: ACTIVE_STATUSES },
      $or: [{ guru: skill.guru }, { shishya: req.user._id }],
      startTime: { $lt: end },
      endTime: { $gt: start },
    });
    if (overlap) {
      return res.status(400).json({ message: 'An overlapping active booking already exists' });
    }

    const settings = await getPlatformSettings();
    const commissionRate = await resolveCommissionRate(skill.guru, settings);
    const quote = buildQuote(skill.hourlyRate, durationMinutes, commissionRate);
    const isFree = quote.totalAmount === 0;

    const booking = await Booking.create({
      shishya: req.user._id,
      guru: skill.guru,
      skill: skill._id,
      startTime: start,
      endTime: end,
      durationMinutes,
      sessionType: ['online', 'in_person', 'call'].includes(sessionType) ? sessionType : 'online',
      notes,
      subtotal: quote.subtotal,
      commissionRate: quote.commissionRate,
      commissionAmount: quote.commissionAmount,
      guruEarning: quote.guruEarning,
      totalAmount: quote.totalAmount,
      status: isFree ? 'Confirmed' : 'Pending',
      paymentDetails: { paymentStatus: isFree ? 'Free' : 'Pending' },
      statusHistory: [{ status: isFree ? 'Confirmed' : 'Pending', at: new Date(), by: req.user._id }],
    });

    await booking.populate([
      { path: 'skill', select: 'title hourlyRate mode media location' },
      { path: 'guru', select: 'name avatar' },
      { path: 'shishya', select: 'name avatar' },
    ]);

    return res.status(201).json({ booking });
  } catch (error) {
    return next(error);
  }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({
      $or: [{ shishya: req.user._id }, { guru: req.user._id }],
    })
      .populate('skill', 'title hourlyRate mode media')
      .populate('guru', 'name avatar')
      .populate('shishya', 'name avatar')
      .sort({ startTime: -1 });

    return res.status(200).json({ bookings });
  } catch (error) {
    return next(error);
  }
};

exports.getGuruBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ guru: req.user._id })
      .populate('skill', 'title hourlyRate mode media')
      .populate('shishya', 'name avatar')
      .populate('guru', 'name avatar')
      .sort({ startTime: -1 });

    return res.status(200).json({ bookings });
  } catch (error) {
    return next(error);
  }
};

exports.cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const isParticipant = [String(booking.shishya), String(booking.guru)].includes(String(req.user._id));
    if (!isParticipant && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Not allowed to cancel this booking' });
    }
    if (!ACTIVE_STATUSES.includes(booking.status)) {
      return res.status(400).json({ message: `Booking cannot be cancelled from ${booking.status}` });
    }

    booking.status = 'Cancelled';
    booking.cancelledBy = req.user._id;
    booking.cancelReason = req.body?.reason || '';
    booking.statusHistory.push({ status: 'Cancelled', at: new Date(), by: req.user._id });
    await booking.save();
    await booking.populate([
      { path: 'skill', select: 'title hourlyRate mode media' },
      { path: 'guru', select: 'name avatar' },
      { path: 'shishya', select: 'name avatar' },
    ]);
    return res.status(200).json({ booking });
  } catch (error) {
    return next(error);
  }
};

exports.updateBookingStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const isGuru = String(booking.guru) === String(req.user._id);
    if (!isGuru && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Only the guru or admin can update booking status' });
    }

    const allowed = {
      Pending: ['Confirmed', 'Cancelled'],
      Confirmed: ['Completed', 'Cancelled'],
      Completed: [],
      Cancelled: [],
    };
    if (!allowed[booking.status] || !allowed[booking.status].includes(status)) {
      return res.status(400).json({ message: `Cannot change status from ${booking.status} to ${status}` });
    }

    booking.status = status;
    if (status === 'Cancelled') {
      booking.cancelledBy = req.user._id;
      booking.cancelReason = req.body?.reason || 'Cancelled by guru';
    }
    booking.statusHistory.push({ status, at: new Date(), by: req.user._id });
    await booking.save();
    await booking.populate([
      { path: 'skill', select: 'title hourlyRate mode media' },
      { path: 'guru', select: 'name avatar' },
      { path: 'shishya', select: 'name avatar' },
    ]);
    return res.status(200).json({ booking });
  } catch (error) {
    return next(error);
  }
};

exports.verifyPaymentAndUpdateBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (String(booking.shishya) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    if (booking.status === 'Pending') {
      booking.status = 'Confirmed';
      booking.paymentDetails.paymentStatus = 'Paid';
      booking.statusHistory.push({ status: 'Confirmed', at: new Date(), by: req.user._id });
      await booking.save();
    }
    return res.status(200).json({ booking });
  } catch (error) {
    return next(error);
  }
};

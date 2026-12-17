const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Skill = require('../models/Skill');

const formatReview = (review) => {
  const obj = typeof review.toObject === 'function' ? review.toObject() : review;
  return { ...obj, reviewer: obj.reviewer || obj.shishya };
};

const listReviews = async (req, res, next) => {
  try {
    const { skillId, guruId } = req.query;
    const filter = {};
    if (skillId && mongoose.Types.ObjectId.isValid(skillId)) filter.skill = skillId;
    if (guruId && mongoose.Types.ObjectId.isValid(guruId)) filter.guru = guruId;

    const reviews = await Review.find(filter)
      .sort({ createdAt: -1 })
      .populate('shishya', 'name avatar');

    const formatted = reviews.map(formatReview);
    const count = formatted.length;
    const averageRating = count
      ? Number((formatted.reduce((sum, item) => sum + item.rating, 0) / count).toFixed(1))
      : 0;

    return res.status(200).json({ reviews: formatted, averageRating, count });
  } catch (error) {
    return next(error);
  }
};

exports.getReviews = listReviews;
exports.getReviewsForSkill = (req, res, next) => {
  req.query.skillId = req.params.skillId;
  return listReviews(req, res, next);
};

exports.getGuruAverageRating = async (req, res, next) => {
  try {
    const stats = await Review.aggregate([
      { $match: { guru: req.user._id } },
      { $group: { _id: '$guru', averageRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    return res.status(200).json({
      averageRating: stats[0] ? Number(stats[0].averageRating.toFixed(1)) : 0,
      count: stats[0] ? stats[0].count : 0,
    });
  } catch (error) {
    return next(error);
  }
};

exports.createReview = async (req, res, next) => {
  try {
    const { bookingId, rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ message: 'Valid bookingId is required' });
    }
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be an integer between 1 and 5' });
    }
    if (!comment || typeof comment !== 'string' || !comment.trim()) {
      return res.status(400).json({ message: 'Comment is required' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (String(booking.shishya) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the shishya of this booking can review it' });
    }
    if (booking.status !== 'Completed') {
      return res.status(400).json({ message: 'You can review only completed sessions' });
    }

    const existing = await Review.findOne({ booking: booking._id });
    if (existing) {
      return res.status(400).json({ message: 'This booking has already been reviewed' });
    }

    const review = await Review.create({
      booking: booking._id,
      shishya: req.user._id,
      guru: booking.guru,
      skill: booking.skill,
      rating: numericRating,
      comment: comment.trim(),
    });

    await Review.getAverageRating(booking.skill);
    await review.populate('shishya', 'name avatar');

    return res.status(201).json({ review: formatReview(review) });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(400).json({ message: 'This booking has already been reviewed' });
    }
    return next(error);
  }
};

exports.getSkillAverageRating = async (skillId) => {
  const skill = await Skill.findById(skillId).select('averageRating');
  return skill ? skill.averageRating : 0;
};

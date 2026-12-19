const crypto = require('crypto');
const QASubmission = require('../models/QASubmission');
const { creditWallet } = require('../utils/wallet');

const getRewardPoints = () => {
  const value = parseInt(process.env.QA_REWARD_POINTS, 10);
  return Number.isFinite(value) && value > 0 ? value : 3;
};

const getDailyCap = () => {
  const value = parseInt(process.env.QA_DAILY_REWARD_CAP, 10);
  return Number.isFinite(value) && value > 0 ? value : 10;
};

const getMinLength = () => {
  const value = parseInt(process.env.QA_MIN_LENGTH, 10);
  return Number.isFinite(value) && value > 0 ? value : 40;
};

const respondError = (res, error) => {
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) console.error('Q&A error:', error);
  const body = { message: error.message || 'Server error' };
  if (typeof error.code === 'string') body.code = error.code;
  return res.status(statusCode).json(body);
};

const hashContent = (title, content) =>
  crypto
    .createHash('sha256')
    .update(`${String(title || '').trim().toLowerCase()}::${String(content || '').trim().toLowerCase().replace(/\s+/g, ' ')}`)
    .digest('hex');

const startOfToday = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

const createSubmission = async (req, res) => {
  try {
    const { title, content, tags } = req.body || {};
    const cleanTitle = String(title || '').trim();
    const cleanContent = String(content || '').trim();
    const minLength = getMinLength();

    if (!cleanTitle) {
      return res.status(400).json({ message: 'Title is required', code: 'VALIDATION_ERROR' });
    }
    if (cleanContent.length < minLength) {
      return res.status(400).json({
        message: `Question must be at least ${minLength} characters`,
        code: 'QA_TOO_SHORT',
      });
    }

    const contentHash = hashContent(cleanTitle, cleanContent);
    const existing = await QASubmission.findOne({ user: req.user._id, contentHash });
    if (existing) {
      return res.status(409).json({ message: 'Duplicate question content', code: 'DUPLICATE_QA' });
    }

    const rewardPoints = getRewardPoints();
    const dailyCap = getDailyCap();
    const todayStart = startOfToday();
    const rewardedToday = await QASubmission.countDocuments({
      user: req.user._id,
      rewardPoints: { $gt: 0 },
      createdAt: { $gte: todayStart },
    });
    const canReward = rewardedToday < dailyCap;

    let submission;
    try {
      submission = await QASubmission.create({
        user: req.user._id,
        title: cleanTitle,
        content: cleanContent,
        contentHash,
        tags: Array.isArray(tags) ? tags : [],
        rewardPoints: 0,
      });
    } catch (error) {
      if (error && error.code === 11000) {
        return res.status(409).json({ message: 'Duplicate question content', code: 'DUPLICATE_QA' });
      }
      throw error;
    }

    let pointsAwarded = 0;
    let wallet = null;
    if (canReward) {
      const idempotencyKey = `qa_reward:${submission._id}`;
      const credit = await creditWallet({
        userId: req.user._id,
        points: rewardPoints,
        type: 'qa_reward',
        bucket: 'bonus_points',
        description: 'Valid Tech Q&A submission',
        refType: 'QASubmission',
        refId: submission._id,
        idempotencyKey,
      });
      wallet = credit.wallet;
      if (!credit.duplicate) pointsAwarded = rewardPoints;
      submission.rewardPoints = pointsAwarded;
      if (credit.transaction) submission.rewardTransactionId = credit.transaction._id;
      await submission.save();
    }

    return res.status(201).json({
      submission,
      rewarded: pointsAwarded > 0,
      pointsAwarded,
      dailyCap,
      rewardedToday: rewardedToday + (pointsAwarded > 0 ? 1 : 0),
      remainingDailyRewards: Math.max(dailyCap - rewardedToday - (pointsAwarded > 0 ? 1 : 0), 0),
      wallet,
    });
  } catch (error) {
    return respondError(res, error);
  }
};

const listSubmissions = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const filter = { status: 'published' };
    const [items, total] = await Promise.all([
      QASubmission.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('user', 'name avatar role'),
      QASubmission.countDocuments(filter),
    ]);
    return res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    return respondError(res, error);
  }
};

module.exports = {
  createSubmission,
  listSubmissions,
  hashContent,
};

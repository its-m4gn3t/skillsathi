const Subscription = require('../models/Subscription');
const Payment = require('../models/Payment');
const Plan = require('../models/Plan');
const User = require('../models/User');
const { logAudit } = require('../utils/audit');
const {
  PREMIUM_PLAN_CODE,
  PREMIUM_PRICE_YEARLY,
  isPremiumActive,
  getActivePremiumSubscription,
} = require('../services/premiumAccess');

const respondError = (res, error) => {
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) console.error('Premium error:', error);
  const body = { message: error.message || 'Server error' };
  if (typeof error.code === 'string') body.code = error.code;
  return res.status(statusCode).json(body);
};

const getPremiumStatus = async (req, res, next) => {
  try {
    await Subscription.updateMany(
      { user: req.user._id, status: 'active', expiresAt: { $lte: new Date() } },
      { $set: { status: 'expired' } }
    );
    const subscription = await getActivePremiumSubscription(req.user._id);
    const premium = Boolean(subscription);
    const payments = await Payment.find({ user: req.user._id, purpose: 'subscription' })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return res.json({
      premium,
      subscription: subscription || null,
      priceYearly: PREMIUM_PRICE_YEARLY,
      planCode: PREMIUM_PLAN_CODE,
      payments: payments.map((p) => ({
        _id: p._id,
        amountInr: p.amountInr,
        status: p.status,
        provider: p.provider,
        planCode: p.planCode,
        billingInterval: p.billingInterval,
        createdAt: p.createdAt,
      })),
    });
  } catch (error) {
    return respondError(res, error);
  }
};

const getPremiumPlan = async (req, res, next) => {
  try {
    const plan = await Plan.findOne({ code: PREMIUM_PLAN_CODE }).lean();
    return res.json({ plan: plan || null, priceYearly: PREMIUM_PRICE_YEARLY });
  } catch (error) {
    return respondError(res, error);
  }
};

/* ---------- Admin controls ---------- */

const listSubscribers = async (req, res, next) => {
  try {
    const { uid, status } = req.query;
    const filter = { planCode: PREMIUM_PLAN_CODE };
    if (status) filter.status = status;
    let userIds = null;
    if (uid) {
      const users = await User.find({ uid: new RegExp(uid, 'i') }).select('_id').lean();
      userIds = users.map((u) => u._id);
    }
    if (userIds) filter.user = { $in: userIds };
    const subs = await Subscription.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('user', 'name email uid role')
      .lean();
    return res.json({ subscribers: subs });
  } catch (error) {
    return respondError(res, error);
  }
};

const grantComplimentary = async (req, res, next) => {
  try {
    const { userId, reason, months } = req.body || {};
    if (!userId) return res.status(400).json({ message: 'userId is required' });
    if (!reason || !reason.trim()) return res.status(400).json({ message: 'An audit reason is required' });
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const duration = Math.max(1, Number(months) || 12);
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setMonth(expiresAt.getMonth() + duration);

    await Subscription.updateMany(
      { user: user._id, planCode: PREMIUM_PLAN_CODE, status: 'active' },
      { $set: { status: 'cancelled' } }
    );

    const subscription = await Subscription.create({
      user: user._id,
      planCode: PREMIUM_PLAN_CODE,
      status: 'active',
      billingInterval: 'yearly',
      startedAt: now,
      expiresAt,
      isComplimentary: true,
      grantedBy: req.user._id,
      grantReason: reason.trim(),
    });

    await logAudit({
      req,
      action: 'premium.complimentary_granted',
      targetType: 'Subscription',
      targetId: subscription._id,
      meta: { userId: String(user._id), reason: reason.trim(), months: duration },
    });

    return res.status(201).json({ subscription });
  } catch (error) {
    return respondError(res, error);
  }
};

const revokeMembership = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.body?.userId;
    const reason = req.body?.reason;
    if (!userId) return res.status(400).json({ message: 'userId is required' });
    if (!reason || !reason.trim()) return res.status(400).json({ message: 'An audit reason is required' });

    const result = await Subscription.updateMany(
      { user: userId, planCode: PREMIUM_PLAN_CODE, status: 'active' },
      { $set: { status: 'cancelled' } }
    );

    await logAudit({
      req,
      action: 'premium.revoked',
      targetType: 'User',
      targetId: userId,
      meta: { reason: reason.trim(), cancelled: result.modifiedCount },
    });

    return res.json({ ok: true, cancelled: result.modifiedCount });
  } catch (error) {
    return respondError(res, error);
  }
};

const configurePrice = async (req, res, next) => {
  try {
    const { priceYearly } = req.body || {};
    const amount = Number(priceYearly);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ message: 'priceYearly must be a positive number' });
    }
    let plan = await Plan.findOne({ code: PREMIUM_PLAN_CODE });
    if (!plan) {
      plan = await Plan.create({
        code: PREMIUM_PLAN_CODE,
        name: 'SkillSathi Premium',
        audience: 'all',
        priceMonthly: Math.round(amount / 12),
        priceYearly: amount,
        isPremium: true,
        features: ['Download all eligible certificate PDFs', 'Certificate re-downloads'],
      });
    } else {
      plan.priceYearly = amount;
      plan.priceMonthly = Math.round(amount / 12);
      plan.isPremium = true;
      await plan.save();
    }
    await logAudit({ req, action: 'premium.price_updated', targetType: 'Plan', targetId: plan._id, meta: { priceYearly: amount } });
    return res.json({ plan });
  } catch (error) {
    return respondError(res, error);
  }
};

const membershipHistory = async (req, res, next) => {
  try {
    const userId = req.params.userId;
    const [subscriptions, payments] = await Promise.all([
      Subscription.find({ user: userId, planCode: PREMIUM_PLAN_CODE }).sort({ createdAt: -1 }).lean(),
      Payment.find({ user: userId, purpose: 'subscription' }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);
    return res.json({ subscriptions, payments });
  } catch (error) {
    return respondError(res, error);
  }
};

module.exports = {
  getPremiumStatus,
  getPremiumPlan,
  listSubscribers,
  grantComplimentary,
  revokeMembership,
  configurePrice,
  membershipHistory,
  isPremiumActive,
};

const Subscription = require('../models/Subscription');
const Plan = require('../models/Plan');

const PREMIUM_PLAN_CODE = 'premium';
const PREMIUM_PRICE_YEARLY = 5000;

const isPremiumActive = async (userId) => {
  if (!userId) return false;
  const now = new Date();
  // Expire stale subscriptions lazily
  await Subscription.updateMany(
    { user: userId, status: 'active', expiresAt: { $lte: now } },
    { $set: { status: 'expired' } }
  );
  const subscription = await Subscription.findOne({
    user: userId,
    status: 'active',
    expiresAt: { $gt: now },
  }).sort({ expiresAt: -1 });
  if (!subscription) return false;
  if (subscription.planCode === PREMIUM_PLAN_CODE) return true;
  const plan = await Plan.findOne({ code: subscription.planCode });
  return Boolean(plan && plan.isPremium);
};

const getActivePremiumSubscription = async (userId) => {
  const now = new Date();
  const subs = await Subscription.find({
    user: userId,
    status: 'active',
    expiresAt: { $gt: now },
  }).sort({ expiresAt: -1 });
  for (const sub of subs) {
    if (sub.planCode === PREMIUM_PLAN_CODE) return sub;
    const plan = await Plan.findOne({ code: sub.planCode });
    if (plan && plan.isPremium) return sub;
  }
  return null;
};

const assertPremiumAccess = async (userId) => {
  const active = await isPremiumActive(userId);
  if (!active) {
    const error = new Error('Premium membership is required to download certificates');
    error.statusCode = 403;
    error.code = 'PREMIUM_REQUIRED';
    throw error;
  }
  return true;
};

module.exports = {
  PREMIUM_PLAN_CODE,
  PREMIUM_PRICE_YEARLY,
  isPremiumActive,
  getActivePremiumSubscription,
  assertPremiumAccess,
};

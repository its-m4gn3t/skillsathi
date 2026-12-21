const Plan = require('../models/Plan');
const Subscription = require('../models/Subscription');
const { getPlatformSettings, getActivePlans } = require('../utils/settings');
const { getOrCreateWallet } = require('../utils/wallet');

const respondError = (res, error) => {
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) console.error('Billing error:', error);
  const body = { message: error.message || 'Server error' };
  if (typeof error.code === 'string') body.code = error.code;
  return res.status(statusCode).json(body);
};

const getPlans = async (req, res) => {
  try {
    const plans = await getActivePlans();
    res.json({ plans });
  } catch (error) {
    respondError(res, error);
  }
};

const getBillingMe = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();

    await Subscription.updateMany(
      { user: userId, status: 'active', expiresAt: { $lte: now } },
      { $set: { status: 'expired' } }
    );

    const [settings, wallet, subscription] = await Promise.all([
      getPlatformSettings(),
      getOrCreateWallet(userId),
      Subscription.findOne({ user: userId, status: 'active', expiresAt: { $gt: now } })
        .sort({ expiresAt: -1 }),
    ]);

    const plan = subscription
      ? await Plan.findOne({ code: subscription.planCode })
      : null;

    const entitlements = {
      commissionRate: plan && plan.commissionRate != null
        ? plan.commissionRate
        : settings.bookingCommissionRate,
      includedPoints: plan ? Number(plan.includedPoints) || 0 : 0,
      features: plan && Array.isArray(plan.features) ? plan.features : [],
    };

    const { isPremiumActive } = require('../services/premiumAccess');
    const premium = await isPremiumActive(userId);

    res.json({
      plan: plan
        ? { code: plan.code, name: plan.name, expiresAt: subscription.expiresAt, isPremium: Boolean(plan.isPremium) }
        : null,
      premium,
      subscription: subscription || null,
      wallet: { balancePoints: wallet.balancePoints },
      pricing: {
        pointsPerRupee: settings.pointsPerRupee,
        callPointsPerMinute: settings.callPointsPerMinute,
        bookingCommissionRate: settings.bookingCommissionRate,
        callPlatformShare: settings.callPlatformShare,
        minTopupInr: settings.minTopupInr,
      },
      entitlements,
    });
  } catch (error) {
    respondError(res, error);
  }
};

module.exports = {
  getPlans,
  getBillingMe,
};

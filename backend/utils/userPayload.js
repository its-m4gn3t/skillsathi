const { effectivePermissions } = require('./access');

const loadModel = (name) => {
  try {
    return require(`../models/${name}`);
  } catch (error) {
    return null;
  }
};

const getActivePlan = async (userId) => {
  try {
    const Subscription = loadModel('Subscription');
    const Plan = loadModel('Plan');
    if (!Subscription || !Plan) return null;

    const subscription = await Subscription.findOne({ user: userId, status: 'active' })
      .sort({ expiresAt: -1 })
      .lean();
    if (!subscription) return null;

    const plan = await Plan.findOne({ code: subscription.planCode }).lean();
    if (!plan) return null;

    return {
      code: plan.code,
      name: plan.name,
      expiresAt: subscription.expiresAt || null,
    };
  } catch (error) {
    return null;
  }
};

const getWalletBalance = async (userId) => {
  try {
    const Wallet = loadModel('Wallet');
    if (!Wallet) return 0;

    const wallet = await Wallet.findOne({ user: userId }).lean();
    if (!wallet || typeof wallet.balancePoints !== 'number') return 0;
    return wallet.balancePoints;
  } catch (error) {
    return 0;
  }
};

const buildUserPayload = async (user) => {
  if (!user) return null;

  const [plan, balancePoints] = await Promise.all([
    getActivePlan(user._id),
    getWalletBalance(user._id),
  ]);

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    bio: user.bio,
    phone: user.phone,
    location: user.location,
    status: user.status || 'active',
    online: !!user.online,
    permissions: effectivePermissions(user),
    plan,
    wallet: { balancePoints },
  };
};

module.exports = { buildUserPayload };

const PlatformSetting = require('../models/PlatformSetting');
const Plan = require('../models/Plan');

const DEFAULT_PLATFORM_SETTINGS = {
  pointsPerRupee: 1,
  callPointsPerMinute: 10,
  bookingCommissionRate: 0.10,
  callPlatformShare: 0.20,
  minTopupInr: 100,
  supportEmail: 'support@skillsathi.com',
};

const DEFAULT_PLANS = [
  {
    code: 'free',
    name: 'Starter',
    audience: 'all',
    priceMonthly: 0,
    priceYearly: 0,
    includedPoints: 0,
    commissionRate: null,
    features: ['Create profile', 'Search & book sessions', 'Chat with bookings', 'Standard support'],
    active: true,
    order: 0,
    popular: false,
  },
  {
    code: 'premium_shishya',
    name: 'Shishya Plus',
    audience: 'Shishya',
    priceMonthly: 199,
    priceYearly: 1990,
    includedPoints: 100,
    commissionRate: null,
    features: ['100 bonus points monthly', 'Priority booking support', 'Call credits at same rate', 'Premium badge'],
    active: true,
    order: 1,
    popular: true,
  },
  {
    code: 'premium_guru',
    name: 'Guru Pro',
    audience: 'Guru',
    priceMonthly: 299,
    priceYearly: 2990,
    includedPoints: 0,
    commissionRate: 0.05,
    features: ['Lower 5% booking commission', 'Featured profile review', 'Advanced earnings insights', 'Priority support'],
    active: true,
    order: 2,
    popular: true,
  },
  {
    code: 'premium',
    name: 'SkillSathi Premium',
    audience: 'all',
    priceMonthly: 417,
    priceYearly: 5000,
    includedPoints: 0,
    commissionRate: null,
    isPremium: true,
    features: [
      'Download all eligible certificate PDFs',
      'Access certificates from different categories',
      'Download achievement certificates',
      'Premium achievement profile',
      'Shareable verified certificate links',
      'Certificate re-downloads',
    ],
    active: true,
    order: 3,
    popular: false,
  },
];

const getPlatformSettings = async () => {
  let settings;
  try {
    settings = await PlatformSetting.findOneAndUpdate(
      { key: 'platform' },
      { $setOnInsert: { key: 'platform', ...DEFAULT_PLATFORM_SETTINGS } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (!error || error.code !== 11000) throw error;
    settings = await PlatformSetting.findOne({ key: 'platform' });
  }

  if (!settings) {
    settings = await PlatformSetting.create({ key: 'platform', ...DEFAULT_PLATFORM_SETTINGS });
  }

  let changed = false;
  Object.entries(DEFAULT_PLATFORM_SETTINGS).forEach(([field, value]) => {
    if (settings[field] === undefined) {
      settings[field] = value;
      changed = true;
    }
  });
  if (changed) await settings.save();

  return settings;
};

const getActivePlans = async (audience) => {
  const filter = { active: true };
  if (audience && audience !== 'all') {
    filter.audience = { $in: ['all', audience] };
  }
  return Plan.find(filter).sort({ order: 1, priceMonthly: 1, createdAt: 1 });
};

const ensureSeedData = async () => {
  const settings = await getPlatformSettings();
  let createdPlans = 0;

  for (const plan of DEFAULT_PLANS) {
    try {
      const result = await Plan.updateOne(
        { code: plan.code },
        { $setOnInsert: plan },
        { upsert: true, setDefaultsOnInsert: true }
      );
      if (result.upsertedCount) createdPlans += 1;
    } catch (error) {
      if (!error || error.code !== 11000) throw error;
    }
  }

  const plans = await Plan.find({}).sort({ order: 1, createdAt: 1 });
  return { settings, plans, createdPlans };
};

module.exports = {
  DEFAULT_PLANS,
  DEFAULT_PLATFORM_SETTINGS,
  getPlatformSettings,
  getActivePlans,
  ensureSeedData,
};

const mongoose = require('mongoose');
const User = require('../models/User');
const Skill = require('../models/Skill');
const Booking = require('../models/Booking');
const Plan = require('../models/Plan');
const AuditLog = require('../models/AuditLog');
const Payment = require('../models/Payment');
const Wallet = require('../models/Wallet');
const PointTransaction = require('../models/PointTransaction');
const Subscription = require('../models/Subscription');
const FreeClass = require('../models/FreeClass');
const QASubmission = require('../models/QASubmission');
const Challenge = require('../models/Challenge');
const ProjectShowcase = require('../models/ProjectShowcase');
const Review = require('../models/Review');
const { getPlatformSettings } = require('../utils/settings');
const { logAudit } = require('../utils/audit');
const { adjustWallet } = require('../utils/wallet');

const ROLES = ['Guru', 'Shishya', 'Admin'];
const STATUSES = ['active', 'suspended'];
const KYC_STATUSES = ['pending', 'verified', 'rejected'];
const PLAN_AUDIENCES = ['all', 'Shishya', 'Guru'];
const SKILL_STATUSES = ['active', 'flagged'];
const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePagination = (query = {}, defaultLimit = 20) => {
  let page = parseInt(query.page, 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  let limit = parseInt(query.limit, 10);
  if (!Number.isFinite(limit) || limit < 1) limit = defaultLimit;
  if (limit > 100) limit = 100;
  return { page, limit, skip: (page - 1) * limit };
};

const pageMeta = (items, total, page, limit) => ({
  items,
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

const toFiniteNumber = (value) => {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : null;
};

const parseBoolean = (value) => {
  if (value === true || value === 'true' || value === 1 || value === '1') return true;
  if (value === false || value === 'false' || value === 0 || value === '0') return false;
  return null;
};

const normalizeStringArray = (value) => {
  if (Array.isArray(value)) {
    if (value.some((item) => typeof item !== 'string')) return null;
    return value.map((item) => item.trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value.split(/\r?\n|,/).map((item) => item.trim()).filter(Boolean);
  }
  return null;
};

const isActiveSubscription = (subscription) => {
  if (!subscription || subscription.status !== 'active') return false;
  if (!subscription.expiresAt) return true;
  return new Date(subscription.expiresAt).getTime() > Date.now();
};

const formatAdminUser = (user, wallet, subscription, planMap) => {
  const plan = subscription && planMap ? planMap.get(subscription.planCode) : null;
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    bio: user.bio,
    phone: user.phone,
    location: user.location,
    address: user.location && user.location.address ? user.location.address : '',
    status: user.status || 'active',
    kyc_status: user.kyc_status || 'pending',
    tier: user.tier || 'freemium',
    online: Boolean(user.online),
    permissions: Array.isArray(user.permissions) ? user.permissions : [],
    lastSeenAt: user.lastSeenAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    wallet: { balancePoints: wallet ? Number(wallet.balancePoints) || 0 : 0 },
    planCode: subscription ? subscription.planCode : null,
    plan: subscription
      ? {
        code: subscription.planCode,
        name: plan ? plan.name : subscription.planCode,
        expiresAt: subscription.expiresAt,
      }
      : null,
  };
};

const buildMonthWindows = (count = 6) => {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const i = count - 1 - index;
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
    return {
      key: `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}`,
      start,
      end,
    };
  });
};

const buildRevenueSeries = async (months = buildMonthWindows()) => {
  const rangeStart = months[0].start;
  const rangeEnd = months[months.length - 1].end;

  const [paymentRows, bookingRows] = await Promise.all([
    Payment.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: rangeStart, $lt: rangeEnd } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
          revenueInr: { $sum: '$amountInr' },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { createdAt: { $gte: rangeStart, $lt: rangeEnd } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
          bookings: { $sum: 1 },
        },
      },
    ]),
  ]);

  const revenueMap = new Map(paymentRows.map((row) => [row._id, row.revenueInr || 0]));
  const bookingMap = new Map(bookingRows.map((row) => [row._id, row.bookings || 0]));

  return months.map((month) => ({
    month: month.key,
    revenueInr: revenueMap.get(month.key) || 0,
    bookings: bookingMap.get(month.key) || 0,
  }));
};

const buildUserGrowthSeries = async (months = buildMonthWindows()) => {
  const rangeStart = months[0].start;
  const rangeEnd = months[months.length - 1].end;

  const rows = await User.aggregate([
    { $match: { createdAt: { $gte: rangeStart, $lt: rangeEnd } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
        newUsers: { $sum: 1 },
        gurus: { $sum: { $cond: [{ $eq: ['$role', 'Guru'] }, 1, 0] } },
        shishyas: { $sum: { $cond: [{ $eq: ['$role', 'Shishya'] }, 1, 0] } },
      },
    },
  ]);

  const byMonth = new Map(rows.map((row) => [row._id, row]));
  let cumulative = await User.countDocuments({ createdAt: { $lt: rangeStart } });

  return months.map((month) => {
    const row = byMonth.get(month.key) || {};
    cumulative += row.newUsers || 0;
    return {
      month: month.key,
      gurus: row.gurus || 0,
      shishyas: row.shishyas || 0,
      newUsers: row.newUsers || 0,
      totalUsers: cumulative,
    };
  });
};

const validatePlanPayload = (body = {}, { partial = false } = {}) => {
  const data = {};
  const errors = [];

  if (!partial || body.code !== undefined) {
    if (typeof body.code !== 'string' || !body.code.trim()) errors.push('code is required');
    else data.code = body.code.trim();
  }

  if (!partial || body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) errors.push('name is required');
    else data.name = body.name.trim();
  }

  if (body.audience !== undefined) {
    if (!PLAN_AUDIENCES.includes(body.audience)) errors.push('audience must be all, Shishya or Guru');
    else data.audience = body.audience;
  } else if (!partial) {
    data.audience = 'all';
  }

  const numericFields = ['priceMonthly', 'priceYearly', 'includedPoints', 'order'];
  numericFields.forEach((field) => {
    if (body[field] !== undefined) {
      const num = toFiniteNumber(body[field]);
      if (num === null || num < 0) errors.push(`${field} must be a non-negative number`);
      else data[field] = num;
    } else if (!partial) {
      data[field] = 0;
    }
  });

  if (body.commissionRate !== undefined) {
    if (body.commissionRate === null) {
      data.commissionRate = null;
    } else {
      const rate = toFiniteNumber(body.commissionRate);
      if (rate === null || rate < 0 || rate > 0.5) errors.push('commissionRate must be null or between 0 and 0.5');
      else data.commissionRate = rate;
    }
  } else if (!partial) {
    data.commissionRate = null;
  }

  if (body.features !== undefined) {
    const features = normalizeStringArray(body.features);
    if (features === null) errors.push('features must be an array of strings');
    else data.features = features;
  } else if (!partial) {
    data.features = [];
  }

  if (body.active !== undefined) {
    const active = parseBoolean(body.active);
    if (active === null) errors.push('active must be a boolean');
    else data.active = active;
  } else if (!partial) {
    data.active = true;
  }

  if (body.popular !== undefined) {
    const popular = parseBoolean(body.popular);
    if (popular === null) errors.push('popular must be a boolean');
    else data.popular = popular;
  } else if (!partial) {
    data.popular = false;
  }

  return { data, errors };
};

exports.getStats = async (req, res, next) => {
  try {
    const activeSkillFilter = { $or: [{ status: 'active' }, { status: { $exists: false } }, { status: null }] };

    const [
      totalUsers,
      gurus,
      shishyas,
      admins,
      activeSkills,
      totalBookings,
      confirmedBookings,
      completedBookings,
      revenueAgg,
      walletAgg,
      recentUsersRaw,
      recentBookings,
      revenueSeries,
      userGrowthSeries,
      pendingKycGurus,
      suspendedUsers,
      freeClasses,
      qaSubmissions,
      challenges,
      showcases,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'Guru' }),
      User.countDocuments({ role: 'Shishya' }),
      User.countDocuments({ role: 'Admin' }),
      Skill.countDocuments(activeSkillFilter),
      Booking.countDocuments({}),
      Booking.countDocuments({ status: 'Confirmed' }),
      Booking.countDocuments({ status: 'Completed' }),
      Payment.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amountInr' } } },
      ]),
      Wallet.aggregate([
        { $group: { _id: null, total: { $sum: '$balancePoints' } } },
      ]),
      User.find({})
        .select('name email role avatar status kyc_status createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Booking.find({})
        .populate('skill', 'title hourlyRate mode')
        .populate('guru', 'name email avatar')
        .populate('shishya', 'name email avatar')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      buildRevenueSeries(),
      buildUserGrowthSeries(),
      User.countDocuments({ role: 'Guru', kyc_status: 'pending' }),
      User.countDocuments({ status: 'suspended' }),
      FreeClass.countDocuments({}),
      QASubmission.countDocuments({}),
      Challenge.countDocuments({}),
      ProjectShowcase.countDocuments({}),
    ]);

    const revenueInr = revenueAgg.length ? Math.round((revenueAgg[0].total || 0) * 100) / 100 : 0;
    const pointsCirculating = walletAgg.length ? walletAgg[0].total || 0 : 0;

    res.json({
      stats: {
        totalUsers,
        gurus,
        shishyas,
        admins,
        activeSkills,
        totalBookings,
        confirmedBookings,
        completedBookings,
        revenueInr,
        pointsCirculating,
        pendingReports: 0,
        pendingKycGurus,
        suspendedUsers,
        freeClasses,
        qaSubmissions,
        challenges,
        showcases,
      },
      recentUsers: recentUsersRaw.map((user) => ({
        ...user,
        status: user.status || 'active',
      })),
      recentBookings,
      revenueSeries,
      userGrowthSeries,
    });
  } catch (error) {
    next(error);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const conditions = [];

    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      conditions.push({ $or: [{ name: rx }, { email: rx }] });
    }

    const role = req.query.role;
    if (role && role !== 'all') {
      if (!ROLES.includes(role)) return res.status(400).json({ message: 'Invalid role filter' });
      conditions.push({ role });
    }

    const status = req.query.status;
    if (status && status !== 'all') {
      if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status filter' });
      if (status === 'active') {
        conditions.push({ $or: [{ status: 'active' }, { status: { $exists: false } }, { status: null }] });
      } else {
        conditions.push({ status });
      }
    }

    const filter = conditions.length ? { $and: conditions } : {};

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    const userIds = users.map((user) => user._id);
    let wallets = [];
    let subscriptions = [];
    let plans = [];

    if (userIds.length) {
      [wallets, subscriptions, plans] = await Promise.all([
        Wallet.find({ user: { $in: userIds } }).lean(),
        Subscription.find({ user: { $in: userIds }, status: 'active' }).sort({ expiresAt: -1 }).lean(),
        Plan.find({}).lean(),
      ]);
    }

    const walletMap = new Map(wallets.map((wallet) => [String(wallet.user), wallet]));
    const planMap = new Map(plans.map((plan) => [plan.code, plan]));
    const subscriptionMap = new Map();
    subscriptions.forEach((subscription) => {
      const key = String(subscription.user);
      if (!subscriptionMap.has(key) && isActiveSubscription(subscription)) {
        subscriptionMap.set(key, subscription);
      }
    });

    const items = users.map((user) => formatAdminUser(
      user,
      walletMap.get(String(user._id)),
      subscriptionMap.get(String(user._id)),
      planMap
    ));

    return res.json(pageMeta(items, total, page, limit));
  } catch (error) {
    return next(error);
  }
};

const validateNewUserPayload = (body = {}) => {
  const data = {};
  const errors = [];

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) errors.push('name is required');
  else data.name = name.slice(0, 80);

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email)) errors.push('A valid email is required');
  else data.email = email;

  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 6) errors.push('password must be at least 6 characters');

  data.role = body.role === undefined ? 'Shishya' : body.role;
  if (!ROLES.includes(data.role)) errors.push(`role must be one of ${ROLES.join(', ')}`);

  data.status = body.status === undefined ? 'active' : body.status;
  if (!STATUSES.includes(data.status)) errors.push(`status must be one of ${STATUSES.join(', ')}`);

  data.kyc_status = body.kyc_status === undefined
    ? (data.role === 'Guru' ? 'pending' : 'verified')
    : body.kyc_status;
  if (!KYC_STATUSES.includes(data.kyc_status)) errors.push(`kyc_status must be one of ${KYC_STATUSES.join(', ')}`);

  if (body.phone !== undefined) {
    if (typeof body.phone !== 'string') errors.push('phone must be a string');
    else data.phone = body.phone.trim();
  }
  if (body.bio !== undefined) {
    if (typeof body.bio !== 'string') errors.push('bio must be a string');
    else data.bio = body.bio.trim();
  }
  if (body.permissions !== undefined) {
    if (!Array.isArray(body.permissions) || body.permissions.some((perm) => typeof perm !== 'string')) {
      errors.push('permissions must be an array of strings');
    } else {
      data.permissions = Array.from(new Set(body.permissions.map((perm) => perm.trim()).filter(Boolean)));
    }
  }

  return { data, errors, password };
};

exports.createUser = async (req, res, next) => {
  try {
    const { data, errors, password } = validateNewUserPayload(req.body || {});
    if (errors.length) return res.status(400).json({ message: errors.join('; ') });

    const existing = await User.findOne({ email: data.email });
    if (existing) return res.status(400).json({ message: 'Email already exists' });

    let created;
    try {
      created = await User.create({ ...data, password });
    } catch (error) {
      if (error && error.code === 11000) return res.status(400).json({ message: 'Email already exists' });
      throw error;
    }

    await logAudit({
      req,
      action: 'user.create',
      targetType: 'User',
      targetId: created._id,
      meta: { email: created.email, role: created.role, name: created.name },
    });

    const safe = created.toObject();
    delete safe.password;
    return res.status(201).json({
      user: formatAdminUser(safe, { balancePoints: 0 }, null, new Map()),
    });
  } catch (error) {
    return next(error);
  }
};

exports.getUserDetails = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = await User.findById(req.params.id).select('-password').lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    const [wallet, subscription, plans] = await Promise.all([
      Wallet.findOne({ user: user._id }).lean(),
      Subscription.findOne({ user: user._id, status: 'active' }).sort({ expiresAt: -1 }).lean(),
      Plan.find({}).lean(),
    ]);

    const activeSubscription = isActiveSubscription(subscription) ? subscription : null;
    const planMap = new Map(plans.map((plan) => [plan.code, plan]));
    const bookingFilter = { $or: [{ guru: user._id }, { shishya: user._id }] };
    const reviewFilter = { $or: [{ guru: user._id }, { shishya: user._id }] };

    const [
      recentBookings, bookingCount, skills, skillCount, transactions, transactionCount,
      reviews, reviewCount,
    ] = await Promise.all([
      Booking.find(bookingFilter)
        .populate('skill', 'title hourlyRate mode')
        .populate('guru', 'name email')
        .populate('shishya', 'name email')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Booking.countDocuments(bookingFilter),
      user.role === 'Guru'
        ? Skill.find({ guru: user._id }).sort({ createdAt: -1 }).limit(10).lean()
        : Promise.resolve([]),
      user.role === 'Guru' ? Skill.countDocuments({ guru: user._id }) : Promise.resolve(0),
      PointTransaction.find({ user: user._id }).sort({ createdAt: -1 }).limit(10).lean(),
      PointTransaction.countDocuments({ user: user._id }),
      Review.find(reviewFilter)
        .populate('skill', 'title')
        .populate('shishya', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Review.countDocuments(reviewFilter),
    ]);

    return res.json({
      user: formatAdminUser(user, wallet, activeSubscription, planMap),
      record: {
        wallet: {
          balancePoints: wallet ? Number(wallet.balancePoints) || 0 : 0,
          bonusPoints: wallet ? Number(wallet.bonusPoints) || 0 : 0,
        },
        counts: {
          bookings: bookingCount,
          skills: skillCount,
          transactions: transactionCount,
          reviews: reviewCount,
        },
        recentBookings,
        skills,
        transactions,
        reviews,
      },
    });
  } catch (error) {
    return next(error);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const actorId = req.user ? String(req.user._id || req.user.id) : null;
    if (actorId && actorId === String(user._id)) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    const currentStatus = user.status || 'active';
    if (user.role === 'Admin' && currentStatus === 'active') {
      const remainingAdmins = await User.countDocuments({
        _id: { $ne: user._id },
        role: 'Admin',
        $or: [{ status: 'active' }, { status: { $exists: false } }, { status: null }],
      });
      if (!remainingAdmins) {
        return res.status(400).json({ message: 'Cannot delete the last active admin' });
      }
    }

    await Promise.all([
      User.deleteOne({ _id: user._id }),
      Wallet.deleteOne({ user: user._id }),
      Subscription.deleteMany({ user: user._id }),
    ]);

    await logAudit({
      req,
      action: 'user.delete',
      targetType: 'User',
      targetId: user._id,
      meta: { email: user.email, role: user.role, name: user.name },
    });

    return res.json({ success: true, id: user._id });
  } catch (error) {
    return next(error);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'User not found' });
    }

    const body = req.body || {};
    const updates = {};

    if (body.role !== undefined) {
      if (!ROLES.includes(body.role)) {
        return res.status(400).json({ message: `Role must be one of ${ROLES.join(', ')}` });
      }
      updates.role = body.role;
    }

    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) {
        return res.status(400).json({ message: `Status must be one of ${STATUSES.join(', ')}` });
      }
      updates.status = body.status;
    }

    if (body.permissions !== undefined) {
      if (!Array.isArray(body.permissions) || body.permissions.some((perm) => typeof perm !== 'string')) {
        return res.status(400).json({ message: 'permissions must be an array of strings' });
      }
      updates.permissions = Array.from(new Set(body.permissions.map((perm) => perm.trim()).filter(Boolean)));
    }

    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || !body.name.trim()) {
        return res.status(400).json({ message: 'name is required' });
      }
      updates.name = body.name.trim().slice(0, 80);
    }

    if (body.email !== undefined) {
      if (typeof body.email !== 'string' || !EMAIL_RE.test(body.email.trim())) {
        return res.status(400).json({ message: 'A valid email is required' });
      }
      updates.email = body.email.trim().toLowerCase();
    }

    if (body.phone !== undefined) {
      if (typeof body.phone !== 'string') {
        return res.status(400).json({ message: 'phone must be a string' });
      }
      updates.phone = body.phone.trim();
    }

    if (body.bio !== undefined) {
      if (typeof body.bio !== 'string') {
        return res.status(400).json({ message: 'bio must be a string' });
      }
      updates.bio = body.bio.trim();
    }

    if (body.kyc_status !== undefined) {
      if (!KYC_STATUSES.includes(body.kyc_status)) {
        return res.status(400).json({ message: `kyc_status must be one of ${KYC_STATUSES.join(', ')}` });
      }
      updates.kyc_status = body.kyc_status;
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: 'No valid fields provided' });
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (updates.email) {
      const duplicate = await User.findOne({ _id: { $ne: user._id }, email: updates.email });
      if (duplicate) return res.status(400).json({ message: 'Email already exists' });
    }

    const nextRole = updates.role || user.role;
    const currentStatus = user.status || 'active';
    const nextStatus = updates.status || currentStatus;
    const actorId = req.user ? String(req.user._id || req.user.id) : null;
    const isSelf = actorId && actorId === String(user._id);

    if (isSelf && nextRole !== 'Admin') {
      return res.status(400).json({ message: 'You cannot change your own admin role' });
    }
    if (isSelf && nextStatus === 'suspended') {
      return res.status(400).json({ message: 'You cannot suspend your own account' });
    }

    if (user.role === 'Admin' && currentStatus === 'active' && (nextRole !== 'Admin' || nextStatus !== 'active')) {
      const remainingAdmins = await User.countDocuments({
        _id: { $ne: user._id },
        role: 'Admin',
        $or: [{ status: 'active' }, { status: { $exists: false } }, { status: null }],
      });
      if (!remainingAdmins) {
        return res.status(400).json({ message: 'Cannot remove or suspend the last active admin' });
      }
    }

    let updated;
    try {
      updated = await User.findByIdAndUpdate(
        user._id,
        { $set: updates },
        { new: true, runValidators: true }
      )
        .select('-password')
        .lean();
    } catch (error) {
      if (error && error.code === 11000) {
        return res.status(400).json({ message: 'Email already exists' });
      }
      throw error;
    }
    if (!updated) return res.status(404).json({ message: 'User not found' });

    const [wallet, subscription, plans] = await Promise.all([
      Wallet.findOne({ user: updated._id }).lean(),
      Subscription.findOne({ user: updated._id, status: 'active' }).sort({ expiresAt: -1 }).lean(),
      Plan.find({}).lean(),
    ]);

    const activeSubscription = isActiveSubscription(subscription) ? subscription : null;
    const planMap = new Map(plans.map((plan) => [plan.code, plan]));
    const formatted = formatAdminUser(updated, wallet, activeSubscription, planMap);

    await logAudit({
      req,
      action: 'user.update',
      targetType: 'User',
      targetId: updated._id,
      meta: { updates },
    });

    return res.json({ user: formatted });
  } catch (error) {
    return next(error);
  }
};

exports.getSkills = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const conditions = [];

    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      conditions.push({ $or: [{ title: rx }, { description: rx }, { tags: rx }] });
    }

    const status = req.query.status;
    if (status && status !== 'all') {
      if (!SKILL_STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status filter' });
      if (status === 'active') {
        conditions.push({ $or: [{ status: 'active' }, { status: { $exists: false } }, { status: null }] });
      } else {
        conditions.push({ status });
      }
    }

    const featuredQuery = req.query.featured;
    if (featuredQuery !== undefined && featuredQuery !== '' && featuredQuery !== 'all') {
      const featured = parseBoolean(featuredQuery);
      if (featured === null) return res.status(400).json({ message: 'Invalid featured filter' });
      if (featured) {
        conditions.push({ featured: true });
      } else {
        conditions.push({ $or: [{ featured: false }, { featured: { $exists: false } }, { featured: null }] });
      }
    }

    const filter = conditions.length ? { $and: conditions } : {};

    const [items, total] = await Promise.all([
      Skill.find(filter)
        .populate('guru', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Skill.countDocuments(filter),
    ]);

    return res.json(pageMeta(items, total, page, limit));
  } catch (error) {
    return next(error);
  }
};

exports.updateSkill = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Skill not found' });
    }

    const body = req.body || {};
    const updates = {};

    if (body.featured !== undefined) {
      const featured = parseBoolean(body.featured);
      if (featured === null) return res.status(400).json({ message: 'featured must be a boolean' });
      updates.featured = featured;
    }

    if (body.status !== undefined) {
      if (!SKILL_STATUSES.includes(body.status)) {
        return res.status(400).json({ message: `status must be one of ${SKILL_STATUSES.join(', ')}` });
      }
      updates.status = body.status;
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: 'No valid fields provided' });
    }

    const skill = await Skill.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('guru', 'name email avatar');

    if (!skill) return res.status(404).json({ message: 'Skill not found' });

    await logAudit({
      req,
      action: 'skill.update',
      targetType: 'Skill',
      targetId: skill._id,
      meta: { updates },
    });

    return res.json({ skill });
  } catch (error) {
    return next(error);
  }
};

exports.getBookings = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    const status = req.query.status;
    if (status && status !== 'all') {
      if (!BOOKING_STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status filter' });
      filter.status = status;
    }

    const [items, total] = await Promise.all([
      Booking.find(filter)
        .populate('skill', 'title hourlyRate mode')
        .populate('guru', 'name email avatar')
        .populate('shishya', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Booking.countDocuments(filter),
    ]);

    return res.json(pageMeta(items, total, page, limit));
  } catch (error) {
    return next(error);
  }
};

exports.getTransactions = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    const type = req.query.type;
    if (type && type !== 'all') filter.type = type;

    const [items, total] = await Promise.all([
      PointTransaction.find(filter)
        .populate('user', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PointTransaction.countDocuments(filter),
    ]);

    return res.json(pageMeta(items, total, page, limit));
  } catch (error) {
    return next(error);
  }
};

exports.getPayments = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    const status = req.query.status;
    if (status && status !== 'all') filter.status = status;

    const purpose = req.query.purpose;
    if (purpose && purpose !== 'all') filter.purpose = purpose;

    const [items, total] = await Promise.all([
      Payment.find(filter)
        .populate('user', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Payment.countDocuments(filter),
    ]);

    return res.json(pageMeta(items, total, page, limit));
  } catch (error) {
    return next(error);
  }
};

exports.adjustUserWallet = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) {
      return res.status(404).json({ message: 'User not found' });
    }

    const body = req.body || {};
    const points = toFiniteNumber(body.points);
    if (points === null || !Number.isInteger(points) || points === 0) {
      return res.status(400).json({ message: 'points must be a non-zero integer' });
    }

    if (typeof body.reason !== 'string' || !body.reason.trim()) {
      return res.status(400).json({ message: 'reason is required' });
    }
    const reason = body.reason.trim();

    const user = await User.findById(req.params.userId).select('_id name email');
    if (!user) return res.status(404).json({ message: 'User not found' });

    let result;
    try {
      result = await adjustWallet({
        userId: user._id,
        points,
        type: 'admin_adjust',
        description: reason,
        refType: 'admin_adjust',
        refId: req.user ? (req.user._id || req.user.id) : undefined,
      });
    } catch (error) {
      if (error && (error.statusCode === 402 || error.code === 'INSUFFICIENT_POINTS')) {
        return res.status(402).json({ message: error.message || 'Insufficient points balance' });
      }
      if (error && error.statusCode === 400) {
        return res.status(400).json({ message: error.message });
      }
      throw error;
    }

    await logAudit({
      req,
      action: 'wallet.adjust',
      targetType: 'User',
      targetId: user._id,
      meta: { points, reason },
    });

    return res.json({
      wallet: result ? result.wallet : null,
      transaction: result ? result.transaction : null,
    });
  } catch (error) {
    return next(error);
  }
};

exports.mintUserWallet = async (req, res, next) => {
  try {
    if (req.user.role !== 'SuperAdmin') {
      return res.status(403).json({ message: 'Only SuperAdmin can mint coins' });
    }
    if (!mongoose.isValidObjectId(req.params.userId)) {
      return res.status(404).json({ message: 'User not found' });
    }
    const points = Number(req.body && req.body.points);
    if (!Number.isInteger(points) || points <= 0) {
      return res.status(400).json({ message: 'points must be a positive integer' });
    }
    const user = await User.findById(req.params.userId).select('_id name email role');
    if (!user) return res.status(404).json({ message: 'User not found' });
    const { creditWallet } = require('../utils/wallet');
    const result = await creditWallet({
      userId: user._id,
      points,
      type: 'admin_adjust',
      description: `Minted by SuperAdmin${req.body.reason ? ' - ' + req.body.reason : ''}`,
      refType: 'mint',
      refId: user._id,
      idempotencyKey: `mint:${user._id}:${Date.now()}`,
    });
    await logAudit({
      req,
      action: 'wallet.mint',
      targetType: 'User',
      targetId: user._id,
      meta: { points, reason: req.body && req.body.reason },
    });
    return res.json({ wallet: result.wallet, transaction: result.transaction });
  } catch (error) {
    return next(error);
  }
};

exports.getPlans = async (req, res, next) => {
  try {
    const plans = await Plan.find({}).sort({ order: 1, priceMonthly: 1, createdAt: 1 }).lean();
    return res.json({ plans });
  } catch (error) {
    return next(error);
  }
};

exports.createPlan = async (req, res, next) => {
  try {
    const { data, errors } = validatePlanPayload(req.body || {});
    if (errors.length) return res.status(400).json({ message: errors.join('; ') });

    const duplicate = await Plan.findOne({
      code: new RegExp(`^${escapeRegex(data.code)}$`, 'i'),
    });
    if (duplicate) return res.status(400).json({ message: 'Plan code already exists' });

    let plan;
    try {
      plan = await Plan.create(data);
    } catch (error) {
      if (error && error.code === 11000) {
        return res.status(400).json({ message: 'Plan code already exists' });
      }
      throw error;
    }

    await logAudit({
      req,
      action: 'plan.create',
      targetType: 'Plan',
      targetId: plan._id,
      meta: { code: plan.code, name: plan.name },
    });

    return res.status(201).json({ plan });
  } catch (error) {
    return next(error);
  }
};

exports.updatePlan = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Plan not found' });
    }

    const plan = await Plan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: 'Plan not found' });

    const { data, errors } = validatePlanPayload(req.body || {}, { partial: true });
    if (errors.length) return res.status(400).json({ message: errors.join('; ') });
    if (!Object.keys(data).length) return res.status(400).json({ message: 'No valid fields provided' });

    if (data.code && data.code !== plan.code) {
      const duplicate = await Plan.findOne({
        _id: { $ne: plan._id },
        code: new RegExp(`^${escapeRegex(data.code)}$`, 'i'),
      });
      if (duplicate) return res.status(400).json({ message: 'Plan code already exists' });
    }

    Object.assign(plan, data);
    try {
      await plan.save();
    } catch (error) {
      if (error && error.code === 11000) {
        return res.status(400).json({ message: 'Plan code already exists' });
      }
      throw error;
    }

    await logAudit({
      req,
      action: 'plan.update',
      targetType: 'Plan',
      targetId: plan._id,
      meta: { updates: data },
    });

    return res.json({ plan });
  } catch (error) {
    return next(error);
  }
};

exports.getAuditLogs = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    const action = typeof req.query.action === 'string' ? req.query.action.trim() : '';
    if (action) {
      filter.action = new RegExp(escapeRegex(action), 'i');
    }

    const [items, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('actor', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return res.json(pageMeta(items, total, page, limit));
  } catch (error) {
    return next(error);
  }
};

exports.getSettings = async (req, res, next) => {
  try {
    const settings = await getPlatformSettings();
    return res.json({ settings });
  } catch (error) {
    return next(error);
  }
};

exports.buildUserGrowthSeries = buildUserGrowthSeries;

exports.updateSettings = async (req, res, next) => {
  try {
    const body = req.body || {};
    const updates = {};

    const positiveIntFields = ['pointsPerRupee', 'callPointsPerMinute', 'minTopupInr'];
    for (const field of positiveIntFields) {
      if (body[field] !== undefined) {
        const value = toFiniteNumber(body[field]);
        if (value === null || !Number.isInteger(value) || value <= 0) {
          return res.status(400).json({ message: `${field} must be a positive integer` });
        }
        updates[field] = value;
      }
    }

    if (body.bookingCommissionRate !== undefined) {
      const rate = toFiniteNumber(body.bookingCommissionRate);
      if (rate === null || rate < 0 || rate > 0.5) {
        return res.status(400).json({ message: 'bookingCommissionRate must be between 0 and 0.5' });
      }
      updates.bookingCommissionRate = rate;
    }

    if (body.callPlatformShare !== undefined) {
      const share = toFiniteNumber(body.callPlatformShare);
      if (share === null || share < 0 || share > 1) {
        return res.status(400).json({ message: 'callPlatformShare must be between 0 and 1' });
      }
      updates.callPlatformShare = share;
    }

    if (body.supportEmail !== undefined) {
      if (typeof body.supportEmail !== 'string' || !body.supportEmail.trim()) {
        return res.status(400).json({ message: 'supportEmail must be a valid email address' });
      }
      const email = body.supportEmail.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: 'supportEmail must be a valid email address' });
      }
      updates.supportEmail = email;
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: 'No valid settings provided' });
    }

    const settings = await getPlatformSettings();
    Object.assign(settings, updates);
    await settings.save();

    await logAudit({
      req,
      action: 'settings.update',
      targetType: 'PlatformSetting',
      targetId: settings._id,
      meta: { updates },
    });

    return res.json({ settings });
  } catch (error) {
    return next(error);
  }
};

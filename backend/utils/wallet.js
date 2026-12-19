const Wallet = require('../models/Wallet');
const PointTransaction = require('../models/PointTransaction');

const TRANSACTION_TYPES = [
  'topup',
  'booking_commission',
  'call_charge',
  'call_earning',
  'admin_adjust',
  'refund',
  'plan_bonus',
  'ai_charge',
  'ai_refund',
  'qa_reward',
];

const BUCKETS = ['purchased_points', 'bonus_points', 'earnable_balance'];

const createError = (statusCode, code, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) error.code = code;
  return error;
};

const normalizePoints = (points, { allowNegative = false, allowZero = false } = {}) => {
  const value = Number(points);
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    throw createError(400, 'INVALID_POINTS', 'Points must be an integer');
  }
  if (!allowZero && value === 0) {
    throw createError(400, 'INVALID_POINTS', 'Points must be non-zero');
  }
  if (!allowNegative && value < 0) {
    throw createError(400, 'INVALID_POINTS', 'Points must be positive');
  }
  return value;
};

const normalizeType = (type) => {
  if (!type || !TRANSACTION_TYPES.includes(type)) {
    throw createError(400, 'INVALID_TRANSACTION_TYPE', 'Invalid point transaction type');
  }
  return type;
};

const getOrCreateWallet = async (userId) => {
  if (!userId) {
    throw createError(400, 'INVALID_USER', 'User is required');
  }

  try {
    return await Wallet.findOneAndUpdate(
      { user: userId },
      { $setOnInsert: { balancePoints: 0 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (error && error.code === 11000) {
      const existing = await Wallet.findOne({ user: userId });
      if (existing) return existing;
    }
    throw error;
  }
};

const findByIdempotencyKey = async (userId, idempotencyKey) => {
  if (!idempotencyKey) return null;
  return PointTransaction.findOne({ user: userId, idempotencyKey });
};

const applyWalletChange = async ({
  userId,
  points,
  type,
  description,
  refType,
  refId,
  idempotencyKey,
  bucket = 'purchased_points',
}) => {
  const resolvedBucket = BUCKETS.includes(bucket) ? bucket : 'purchased_points';
  const balanceField = resolvedBucket === 'bonus_points' ? 'bonusPoints' : 'balancePoints';
  const wallet = await getOrCreateWallet(userId);
  const existing = await findByIdempotencyKey(userId, idempotencyKey);
  if (existing) {
    return { wallet, transaction: existing, duplicate: true };
  }

  let updatedWallet;
  if (points < 0) {
    const requiredPoints = Math.abs(points);
    if (Number(wallet[balanceField] || 0) < requiredPoints) {
      throw createError(402, 'INSUFFICIENT_POINTS', 'Insufficient points');
    }
    updatedWallet = await Wallet.findOneAndUpdate(
      { _id: wallet._id, [balanceField]: { $gte: requiredPoints } },
      { $inc: { [balanceField]: -requiredPoints } },
      { new: true }
    );
    if (!updatedWallet) {
      throw createError(402, 'INSUFFICIENT_POINTS', 'Insufficient points');
    }
  } else {
    updatedWallet = await Wallet.findOneAndUpdate(
      { _id: wallet._id },
      { $inc: { [balanceField]: points } },
      { new: true }
    );
    if (!updatedWallet) {
      throw createError(404, 'WALLET_NOT_FOUND', 'Wallet not found');
    }
  }

  const transactionData = {
    user: userId,
    type,
    points,
    bucket: resolvedBucket,
    balanceAfter: updatedWallet[balanceField],
    description,
    refType,
    refId,
  };
  if (idempotencyKey) transactionData.idempotencyKey = idempotencyKey;

  try {
    const transaction = await PointTransaction.create(transactionData);
    return { wallet: updatedWallet, transaction, duplicate: false };
  } catch (error) {
    if (error && error.code === 11000 && idempotencyKey) {
      const rollbackWallet = await Wallet.findByIdAndUpdate(
        wallet._id,
        { $inc: { [balanceField]: -points } },
        { new: true }
      );
      const duplicate = await PointTransaction.findOne({ idempotencyKey });
      if (duplicate) {
        return {
          wallet: rollbackWallet || updatedWallet,
          transaction: duplicate,
          duplicate: true,
        };
      }
    }
    throw error;
  }
};

const creditWallet = async ({
  userId,
  points,
  type,
  description,
  refType,
  refId,
  idempotencyKey,
  bucket,
}) => {
  const value = normalizePoints(points, { allowNegative: false });
  return applyWalletChange({
    userId,
    points: value,
    type: normalizeType(type),
    description,
    refType,
    refId,
    idempotencyKey,
    bucket,
  });
};

const debitWallet = async ({
  userId,
  points,
  type,
  description,
  refType,
  refId,
  idempotencyKey,
  bucket,
}) => {
  const value = normalizePoints(points, { allowNegative: false });
  return applyWalletChange({
    userId,
    points: -value,
    type: normalizeType(type),
    description,
    refType,
    refId,
    idempotencyKey,
    bucket,
  });
};

const adjustWallet = async ({ userId, points, type = 'admin_adjust', ...rest }) => {
  const value = normalizePoints(points, { allowNegative: true });
  if (value > 0) {
    return creditWallet({ userId, points: value, type, ...rest });
  }
  return debitWallet({ userId, points: Math.abs(value), type, ...rest });
};

module.exports = {
  getOrCreateWallet,
  creditWallet,
  debitWallet,
  adjustWallet,
};

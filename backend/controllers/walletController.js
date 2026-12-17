const PointTransaction = require('../models/PointTransaction');
const { getOrCreateWallet } = require('../utils/wallet');

const respondError = (res, error) => {
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) console.error('Wallet error:', error);
  const body = { message: error.message || 'Server error' };
  if (typeof error.code === 'string') body.code = error.code;
  return res.status(statusCode).json(body);
};

const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
  return { page, limit };
};

const getWallet = async (req, res) => {
  try {
    const wallet = await getOrCreateWallet(req.user._id);
    res.json({ wallet });
  } catch (error) {
    respondError(res, error);
  }
};

const getTransactions = async (req, res) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const filter = { user: req.user._id };

    const [items, total] = await Promise.all([
      PointTransaction.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      PointTransaction.countDocuments(filter),
    ]);

    res.json({
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    respondError(res, error);
  }
};

module.exports = {
  getWallet,
  getTransactions,
};

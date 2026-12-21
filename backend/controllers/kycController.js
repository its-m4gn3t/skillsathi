const User = require('../models/User');
const { creditWallet } = require('../utils/wallet');

exports.submitKyc = async (req, res, next) => {
  try {
    const { document } = req.body || {};
    if (!document || !document.trim()) {
      return res.status(400).json({ message: 'document proof is required' });
    }
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.kyc_document = document.trim();
    user.kyc_status = 'pending';
    await user.save();
    return res.json({ message: 'KYC document submitted for review', kyc_status: user.kyc_status });
  } catch (err) {
    return next(err);
  }
};

exports.verifyKyc = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { status } = req.body || {};
    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'status must be verified or rejected' });
    }
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.kyc_status = status;
    if (status === 'verified') {
      user.kyc_verified_at = new Date();
      // Credit 499 bonus points
      await creditWallet({
        userId: user._id,
        points: 499,
        type: 'kyc_reward',
        description: 'KYC verification reward',
        idempotencyKey: `kyc-reward-${user._id}`,
      });
    }
    await user.save();
    return res.json({ message: `KYC ${status}`, kyc_status: user.kyc_status });
  } catch (err) {
    return next(err);
  }
};

exports.getKycStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('kyc_status kyc_document kyc_verified_at');
    return res.json({ kyc_status: user.kyc_status, kyc_document: user.kyc_document, kyc_verified_at: user.kyc_verified_at });
  } catch (err) {
    return next(err);
  }
};

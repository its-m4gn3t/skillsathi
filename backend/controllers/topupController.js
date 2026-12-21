const { getOrCreateWallet, creditWallet } = require('../utils/wallet');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

exports.creditByUid = async (req, res) => {
  try {
    const { uid, points, reason } = req.body || {};
    const amount = Number(points);
    if (!uid || !Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({ message: 'uid and positive integer points are required' });
    }
    const user = await User.findOne({ uid });
    if (!user) return res.status(404).json({ message: 'User not found for this UID' });
    const { wallet, transaction } = await creditWallet({
      userId: user._id,
      points: amount,
      type: 'admin_adjust',
      description: `Top-up by UID ${uid}${reason ? ' - ' + reason : ''}`,
      refType: 'User',
      refId: user._id,
      idempotencyKey: `topup_uid:${uid}:${Date.now()}`,
    });
    await AuditLog.create({
      actor: req.user._id,
      action: 'topup.credit_by_uid',
      targetType: 'User',
      targetId: user._id,
      meta: { uid, points: amount, reason },
      ip: req.ip,
    });
    return res.json({ message: 'Points credited', user: { _id: user._id, name: user.name, uid: user.uid }, wallet, transaction });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ message: err.message || 'Could not credit points' });
  }
};

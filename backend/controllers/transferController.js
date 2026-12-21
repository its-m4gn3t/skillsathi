const User = require('../models/User');
const { creditWallet, debitWallet, getOrCreateWallet } = require('../utils/wallet');

exports.transferCoins = async (req, res) => {
  try {
    const { fromUid, toUid, points, reason } = req.body || {};
    const amount = Number(points);
    if (!fromUid || !toUid || !Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({ message: 'fromUid, toUid and positive integer points are required' });
    }
    const fromUser = await User.findOne({ uid: fromUid });
    const toUser = await User.findOne({ uid: toUid });
    if (!fromUser) return res.status(404).json({ message: 'From user not found' });
    if (!toUser) return res.status(404).json({ message: 'To user not found' });
    // Users cannot send coins to Admin or SuperAdmin; only to Guru/Shishya
    if (toUser.role === 'Admin' || toUser.role === 'SuperAdmin') {
      return res.status(403).json({ message: 'Cannot send coins to Admin or SuperAdmin' });
    }
    // Check sender balance (purchasable points)
    const fromWallet = await getOrCreateWallet(fromUser._id);
    if (fromWallet.balancePoints < amount) {
      return res.status(402).json({ message: 'Insufficient points balance', code: 'INSUFFICIENT_POINTS' });
    }
    // Debit sender
    const { wallet: fromNewWallet, transaction: fromTx } = await debitWallet({
      userId: fromUser._id,
      points: amount,
      type: 'transfer',
      description: `Transfer to ${toUser.role}: ${toUid}${reason ? ' - ' + reason : ''}`,
      refType: 'User',
      refId: toUser._id,
      idempotencyKey: `transfer:${fromUser._id}:${toUser._id}:${Date.now()}`,
    });
    // Credit receiver
    const { wallet: toNewWallet, transaction: toTx } = await creditWallet({
      userId: toUser._id,
      points: amount,
      type: 'transfer',
      description: `Received transfer from ${fromUser.role}: ${fromUid}${reason ? ' - ' + reason : ''}`,
      refType: 'User',
      refId: fromUser._id,
      idempotencyKey: `transfer:${toUser._id}:${fromUser._id}:${Date.now()}`,
    });
    return res.json({
      message: 'Points transferred',
      from: { name: fromUser.name, uid: fromUser.uid, balance: fromNewWallet.balancePoints },
      to: { name: toUser.name, uid: toUser.uid, balance: toNewWallet.balancePoints },
      transaction: toTx,
    });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ message: err.message || 'Could not transfer points' });
  }
};

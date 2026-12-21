const Booking = require('../models/Booking');
const { creditWallet, debitWallet } = require('../utils/wallet');

exports.signContract = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.shishya.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the shishya can sign the contract' });
    }
    if (booking.contractSigned) {
      return res.status(400).json({ message: 'Contract already signed' });
    }
    booking.contractSigned = true;
    booking.contractSignedAt = new Date();
    await booking.save();

    // Transfer coins from shishya to guru
    const amount = booking.totalAmount || 0;
    if (amount > 0) {
      await debitWallet({
        userId: booking.shishya,
        points: amount,
        type: 'session_payment',
        description: `Session payment for booking ${booking._id}`,
        idempotencyKey: `session-pay-${booking._id}`,
      });
      await creditWallet({
        userId: booking.guru,
        points: amount,
        type: 'session_earning',
        description: `Session earning for booking ${booking._id}`,
        idempotencyKey: `session-earn-${booking._id}`,
      });
    }
    return res.json({ message: 'Contract signed and payment transferred', booking });
  } catch (err) {
    return next(err);
  }
};

exports.getContractStatus = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).select('contractSigned contractSignedAt');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    return res.json({ contractSigned: booking.contractSigned, contractSignedAt: booking.contractSignedAt });
  } catch (err) {
    return next(err);
  }
};

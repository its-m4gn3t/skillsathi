const mongoose = require('mongoose');
const CallSession = require('../models/CallSession');

const getIceServers = async (req, res) => {
  const iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
  if (process.env.TURN_URL) {
    iceServers.push({
      urls: process.env.TURN_URL,
      username: process.env.TURN_USERNAME || '',
      credential: process.env.TURN_CREDENTIAL || '',
    });
  }
  return res.status(200).json({ iceServers });
};

const getCallHistory = async (req, res) => {
  try {
    const filter = {
      $or: [{ caller: req.user._id }, { callee: req.user._id }],
    };
    if (req.query.bookingId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.bookingId)) {
        return res.status(400).json({ message: 'Invalid booking id' });
      }
      filter.booking = req.query.bookingId;
    }
    const calls = await CallSession.find(filter)
      .populate('caller', 'name avatar')
      .populate('callee', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(50);
    return res.status(200).json({ calls });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Server error' });
  }
};

const getCallById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Call not found' });
    }
    const call = await CallSession.findById(req.params.id);
    if (!call) return res.status(404).json({ message: 'Call not found' });
    const isParticipant = [String(call.caller), String(call.callee)].includes(String(req.user._id));
    if (!isParticipant) return res.status(403).json({ message: 'Not allowed to view this call' });
    return res.status(200).json({ call });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Server error' });
  }
};

module.exports = {
  getIceServers,
  getCallHistory,
  getCallById,
};

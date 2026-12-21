const Attendance = require('../models/Attendance');
const User = require('../models/User');

exports.checkin = async (req, res, next) => {
  try {
    const minutes = Number(req.body?.minutes || 0);
    if (!Number.isInteger(minutes) || minutes < 0) {
      return res.status(400).json({ message: 'minutes must be a non-negative integer' });
    }
    const today = new Date().toISOString().slice(0, 10);
    const doc = await Attendance.findOneAndUpdate(
      { user: req.user._id, date: today },
      { $inc: { minutes } },
      { upsert: true, new: true }
    );
    return res.json({ attendance: doc });
  } catch (err) {
    return next(err);
  }
};

exports.getStreak = async (req, res, next) => {
  try {
    const records = await Attendance.find({ user: req.user._id }).sort({ date: -1 }).limit(365).lean();
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < records.length; i++) {
      const expected = new Date(today);
      expected.setDate(expected.getDate() - i);
      const expectedStr = expected.toISOString().slice(0, 10);
      const rec = records.find((r) => r.date === expectedStr);
      if (rec && rec.minutes >= 30) {
        streak++;
      } else {
        break;
      }
    }
    return res.json({ streak, records: records.slice(0, 30) });
  } catch (err) {
    return next(err);
  }
};

exports.getCalendar = async (req, res, next) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const records = await Attendance.find({
      user: req.user._id,
      date: { $regex: `^${month}` },
    }).lean();
    return res.json({ month, records });
  } catch (err) {
    return next(err);
  }
};

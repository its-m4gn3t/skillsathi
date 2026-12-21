const LearningProfile = require('../models/LearningProfile');

exports.getProfile = async (req, res, next) => {
  try {
    const profile = await LearningProfile.findOne({ user: req.user._id }).lean();
    return res.json({ profile: profile || null });
  } catch (err) {
    return next(err);
  }
};

exports.upsertProfile = async (req, res, next) => {
  try {
    const body = req.body || {};
    const allowed = ['goal', 'skillLevel', 'reason', 'dailyStudyMinutes', 'preferredLanguage', 'targetDate', 'learningInterests', 'explanationStyle'];
    const update = {};
    for (const key of allowed) {
      if (body[key] !== undefined) update[key] = body[key];
    }
    const profile = await LearningProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: update },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.json({ profile });
  } catch (err) {
    return next(err);
  }
};

exports.deleteProfile = async (req, res, next) => {
  try {
    await LearningProfile.deleteOne({ user: req.user._id });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
};

const LearningMemory = require('../models/LearningMemory');

exports.getMemory = async (req, res, next) => {
  try {
    const memory = await LearningMemory.findOne({ user: req.user._id }).lean();
    return res.json({ memory: memory || null });
  } catch (err) {
    return next(err);
  }
};

exports.upsertMemory = async (req, res, next) => {
  try {
    const body = req.body || {};
    const allowed = ['topicsStudied', 'completedExercises', 'weakAreas', 'strongAreas', 'currentRoadmap', 'consentGiven'];
    const update = {};
    for (const key of allowed) {
      if (body[key] !== undefined) update[key] = body[key];
    }
    update.lastUpdated = new Date();
    const memory = await LearningMemory.findOneAndUpdate(
      { user: req.user._id },
      { $set: update },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.json({ memory });
  } catch (err) {
    return next(err);
  }
};

exports.deleteMemory = async (req, res, next) => {
  try {
    await LearningMemory.deleteOne({ user: req.user._id });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
};

exports.addTopic = async (req, res, next) => {
  try {
    const topic = (req.body?.topic || '').trim();
    if (!topic) return res.status(400).json({ message: 'topic is required' });
    const memory = await LearningMemory.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { topicsStudied: topic }, $set: { lastUpdated: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.json({ memory });
  } catch (err) {
    return next(err);
  }
};

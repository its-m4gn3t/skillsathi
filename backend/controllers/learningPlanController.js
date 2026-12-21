const LearningPlan = require('../models/LearningPlan');
const LearningProfile = require('../models/LearningProfile');
const { createHttpError } = require('../services/ai/policy');

exports.listPlans = async (req, res, next) => {
  try {
    const plans = await LearningPlan.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.json({ plans });
  } catch (err) {
    return next(err);
  }
};

exports.createPlan = async (req, res, next) => {
  try {
    const { title, goal, totalDays, milestones } = req.body || {};
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'title is required' });
    }
    const plan = await LearningPlan.create({
      user: req.user._id,
      title: title.trim(),
      goal: (goal || '').trim(),
      totalDays: Number(totalDays) || 30,
      milestones: Array.isArray(milestones) ? milestones : [],
    });
    return res.status(201).json({ plan });
  } catch (err) {
    return next(err);
  }
};

exports.updatePlan = async (req, res, next) => {
  try {
    const plan = await LearningPlan.findOne({ _id: req.params.id, user: req.user._id });
    if (!plan) return res.status(404).json({ message: 'Plan not found' });
    const body = req.body || {};
    if (body.title !== undefined) plan.title = body.title;
    if (body.goal !== undefined) plan.goal = body.goal;
    if (body.totalDays !== undefined) plan.totalDays = body.totalDays;
    if (body.status !== undefined) plan.status = body.status;
    if (Array.isArray(body.milestones)) plan.milestones = body.milestones;
    await plan.save();
    return res.json({ plan });
  } catch (err) {
    return next(err);
  }
};

exports.deletePlan = async (req, res, next) => {
  try {
    await LearningPlan.deleteOne({ _id: req.params.id, user: req.user._id });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
};

exports.generatePlan = async (req, res, next) => {
  try {
    const profile = await LearningProfile.findOne({ user: req.user._id }).lean();
    const goal = (req.body?.goal || profile?.goal || 'General learning').trim();
    const level = profile?.skillLevel || 'beginner';
    const daily = profile?.dailyStudyMinutes || 30;
    const totalDays = Number(req.body?.totalDays) || 30;

    // Generate a simple structured roadmap based on goal and level
    const phases = [
      { title: 'Fundamentals', days: Math.ceil(totalDays * 0.25), tasks: ['Learn core concepts', 'Complete beginner exercises', 'Review basics'] },
      { title: 'Core Skills', days: Math.ceil(totalDays * 0.3), tasks: ['Practice daily', 'Build small projects', 'Study examples'] },
      { title: 'Advanced Topics', days: Math.ceil(totalDays * 0.25), tasks: ['Tackle harder problems', 'Read documentation', 'Join study groups'] },
      { title: 'Projects & Review', days: Math.ceil(totalDays * 0.2), tasks: ['Build a capstone project', 'Review weak areas', 'Take a practice quiz'] },
    ];

    const milestones = phases.map((p) => ({
      title: p.title,
      description: `Phase for ${goal} at ${level} level`,
      days: p.days,
      tasks: p.tasks,
      completed: false,
    }));

    const plan = await LearningPlan.create({
      user: req.user._id,
      title: `Learning plan: ${goal}`,
      goal,
      totalDays,
      milestones,
    });
    return res.status(201).json({ plan });
  } catch (err) {
    return next(err);
  }
};

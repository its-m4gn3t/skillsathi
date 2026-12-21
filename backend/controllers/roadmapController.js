const RoadmapProgress = require('../models/RoadmapProgress');
const Attendance = require('../models/Attendance');
const ROADMAPS = require('../data/roadmaps');

const countLessons = (roadmap) =>
  roadmap.stages.reduce(
    (total, stage) => total + stage.modules.reduce((t, m) => t + m.lessons.length, 0),
    0
  );

exports.listRoadmaps = async (req, res, next) => {
  try {
    const roadmaps = ROADMAPS.map((r) => ({
      slug: r.slug,
      number: r.number,
      title: r.title,
      description: r.description,
      duration: r.duration,
      modules: r.stages.reduce((t, s) => t + s.modules.length, 0),
      lessons: countLessons(r),
      stages: r.stages.map((s) => ({ number: s.number, label: s.label, summary: s.summary })),
    }));
    return res.json({ roadmaps });
  } catch (err) {
    return next(err);
  }
};

exports.getRoadmap = async (req, res, next) => {
  try {
    const roadmap = ROADMAPS.find((r) => r.slug === req.params.slug);
    if (!roadmap) return res.status(404).json({ message: 'Roadmap not found' });
    let progress = [];
    if (req.user) {
      progress = await RoadmapProgress.find({ user: req.user._id, roadmapSlug: roadmap.slug }).lean();
    }
    const completedSet = new Set(progress.map((p) => `${p.moduleTitle}::${p.lesson}`));
    const stages = roadmap.stages.map((stage) => ({
      ...stage,
      modules: stage.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((lesson) => ({
          title: lesson,
          completed: completedSet.has(`${m.title}::${lesson}`),
        })),
      })),
    }));
    return res.json({
      roadmap: { ...roadmap, stages },
      totalLessons: countLessons(roadmap),
      completedLessons: completedSet.size,
    });
  } catch (err) {
    return next(err);
  }
};

exports.markLesson = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const { moduleTitle, lesson } = req.body || {};
    const roadmap = ROADMAPS.find((r) => r.slug === slug);
    if (!roadmap) return res.status(404).json({ message: 'Roadmap not found' });
    if (!moduleTitle || !lesson) {
      return res.status(400).json({ message: 'moduleTitle and lesson are required' });
    }
    // Record lesson progress
    await RoadmapProgress.findOneAndUpdate(
      { user: req.user._id, roadmapSlug: slug, moduleTitle, lesson },
      { $setOnInsert: { completedAt: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    // Mark attendance for today (USP: attendance-driven learning)
    const today = new Date().toISOString().slice(0, 10);
    await Attendance.findOneAndUpdate(
      { user: req.user._id, date: today },
      { $inc: { minutes: 30 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.json({ ok: true, marked: `${moduleTitle}::${lesson}` });
  } catch (err) {
    return next(err);
  }
};

exports.getProgress = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const roadmap = ROADMAPS.find((r) => r.slug === slug);
    if (!roadmap) return res.status(404).json({ message: 'Roadmap not found' });
    const progress = await RoadmapProgress.find({ user: req.user._id, roadmapSlug: slug }).lean();
    return res.json({
      roadmapSlug: slug,
      totalLessons: countLessons(roadmap),
      completedLessons: progress.length,
      progress: progress.map((p) => ({ moduleTitle: p.moduleTitle, lesson: p.lesson, completedAt: p.completedAt })),
    });
  } catch (err) {
    return next(err);
  }
};

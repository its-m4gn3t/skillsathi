const User = require('../models/User');
const Skill = require('../models/Skill');
const Booking = require('../models/Booking');

exports.recommendGurus = async (req, res, next) => {
  try {
    const topic = (req.query.topic || '').trim();
    const query = { role: 'Guru', kyc_status: 'verified' };
    if (topic) {
      query.$or = [
        { bio: { $regex: topic, $options: 'i' } },
        { skills: { $regex: topic, $options: 'i' } },
      ];
    }
    const gurus = await User.find(query).select('name bio skills uid').limit(10).lean();
    const guruIds = gurus.map((g) => g._id);
    const skills = await Skill.find({ guru: { $in: guruIds }, status: 'active' }).select('title guru price').lean();
    const skillMap = {};
    for (const s of skills) {
      if (!skillMap[s.guru]) skillMap[s.guru] = [];
      skillMap[s.guru].push(s);
    }
    const results = gurus.map((g) => ({
      _id: g._id,
      name: g.name,
      bio: g.bio,
      uid: g.uid,
      skills: skillMap[g._id] || [],
    }));
    return res.json({ gurus: results });
  } catch (err) {
    return next(err);
  }
};

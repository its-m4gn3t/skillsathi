const express = require('express');
const jwt = require('jsonwebtoken');
const { protect } = require('../middlewares/auth');
const User = require('../models/User');
const rc = require('../controllers/roadmapController');

const router = express.Router();

// Optional auth: populate req.user if a valid token exists, but do not block.
const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user && user.status !== 'suspended') req.user = user;
  } catch (err) {
    // ignore invalid token for public read
  }
  return next();
};

router.get('/', rc.listRoadmaps);
router.get('/:slug', optionalAuth, rc.getRoadmap);
router.get('/:slug/progress', protect, rc.getProgress);
router.post('/:slug/lessons', protect, rc.markLesson);

module.exports = router;

const express = require('express');
const { protect } = require('../middlewares/auth');
const ac = require('../controllers/attendanceController');

const router = express.Router();

router.post('/checkin', protect, ac.checkin);
router.get('/streak', protect, ac.getStreak);
router.get('/calendar', protect, ac.getCalendar);

module.exports = router;

const express = require('express');
const { protect } = require('../middlewares/auth');
const { requirePermission } = require('../middlewares/role');
const nc = require('../controllers/notificationController');

const router = express.Router();

router.get('/', protect, nc.getMyNotifications);
router.patch('/:id/read', protect, nc.markRead);
router.post('/', protect, requirePermission('admin:stats.read'), nc.sendNotification);

module.exports = router;

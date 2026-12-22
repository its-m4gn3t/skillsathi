const express = require('express');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const nc = require('../controllers/notificationController');

const router = express.Router();

router.get('/', protect, nc.getMyNotifications);
router.get('/unread-count', protect, nc.getUnreadCount);
router.patch('/read-all', protect, nc.markAllRead);
router.patch('/:id/read', protect, nc.markRead);
router.post('/', protect, authorize('Admin'), nc.sendNotification);

module.exports = router;

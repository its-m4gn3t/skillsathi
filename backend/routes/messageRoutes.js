const express = require('express');
const {
  getThreads,
  getMessages,
  markRead,
  sendMessageRest,
} = require('../controllers/messageController');
const { protect } = require('../middlewares/auth');
const router = express.Router();

router.get('/threads', protect, getThreads);
router.get('/:userId', protect, getMessages);
router.post('/:userId/read', protect, markRead);
router.post('/:userId', protect, sendMessageRest);

module.exports = router;

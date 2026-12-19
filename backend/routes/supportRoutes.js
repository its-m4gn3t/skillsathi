const express = require('express');
const { getMyChat, sendMyMessage } = require('../controllers/supportController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.get('/chat', protect, getMyChat);
router.post('/chat', protect, sendMyMessage);

module.exports = router;

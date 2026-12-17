const express = require('express');
const { getIceServers, getCallHistory, getCallById } = require('../controllers/callController');
const { protect } = require('../middlewares/auth');
const router = express.Router();

router.get('/ice-servers', protect, getIceServers);
router.get('/history', protect, getCallHistory);
router.get('/:id', protect, getCallById);

module.exports = router;

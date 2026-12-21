const express = require('express');
const { protect } = require('../middlewares/auth');
const transferController = require('../controllers/transferController');

const router = express.Router();

router.post('/send', protect, transferController.transferCoins);

module.exports = router;

const express = require('express');
const { protect } = require('../middlewares/auth');
const { requirePermission } = require('../middlewares/role');
const topupController = require('../controllers/topupController');

const router = express.Router();

router.post('/credit', protect, requirePermission('topup:manage'), topupController.creditByUid);

module.exports = router;

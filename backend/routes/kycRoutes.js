const express = require('express');
const { protect, requirePermission } = require('../middlewares/auth');
const kc = require('../controllers/kycController');

const router = express.Router();

router.get('/status', protect, kc.getKycStatus);
router.post('/submit', protect, kc.submitKyc);
router.post('/verify/:userId', protect, requirePermission('admin:users.manage'), kc.verifyKyc);

module.exports = router;

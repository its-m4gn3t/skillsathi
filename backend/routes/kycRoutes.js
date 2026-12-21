const express = require('express');
const { protect } = require('../middlewares/auth');
const { requirePermission } = require('../middlewares/role');
const kc = require('../controllers/kycController');

const router = express.Router();

router.get('/status', protect, kc.getKycStatus);
router.post('/submit', protect, kc.submitKyc);
router.post('/verify/:userId', protect, requirePermission('admin:users.update'), kc.verifyKyc);

module.exports = router;

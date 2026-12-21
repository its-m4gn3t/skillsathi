const express = require('express');
const { protect } = require('../middlewares/auth');
const { requirePermission, requireAdmin } = require('../middlewares/role');
const pc = require('../controllers/premiumController');

const router = express.Router();

router.get('/status', protect, pc.getPremiumStatus);
router.get('/plan', pc.getPremiumPlan);

// Admin controls
router.get('/subscribers', protect, requirePermission('admin:plans.read'), pc.listSubscribers);
router.get('/history/:userId', protect, requirePermission('admin:plans.read'), pc.membershipHistory);
router.post('/grant', protect, requireAdmin, pc.grantComplimentary);
router.post('/revoke/:userId', protect, requireAdmin, pc.revokeMembership);
router.put('/price', protect, requireAdmin, pc.configurePrice);

module.exports = router;

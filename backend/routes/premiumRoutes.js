const express = require('express');
const { protect } = require('../middlewares/auth');
const { requirePermission } = require('../middlewares/role');
const pc = require('../controllers/premiumController');

const router = express.Router();

router.get('/status', protect, pc.getPremiumStatus);
router.get('/plan', pc.getPremiumPlan);

// Admin controls
router.get('/subscribers', protect, requirePermission('admin:plans.read'), pc.listSubscribers);
router.get('/history/:userId', protect, requirePermission('admin:plans.read'), pc.membershipHistory);
router.post('/grant', protect, requirePermission('admin:plans.update'), pc.grantComplimentary);
router.post('/revoke/:userId', protect, requirePermission('admin:plans.update'), pc.revokeMembership);
router.put('/price', protect, requirePermission('admin:plans.update'), pc.configurePrice);

module.exports = router;

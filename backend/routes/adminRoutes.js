const express = require('express');
const { protect } = require('../middlewares/auth');
const { requirePermission, requireAdmin } = require('../middlewares/role');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.get('/stats', protect, requirePermission('admin:stats.read'), adminController.getStats);

router.get('/users', protect, requirePermission('admin:users.read'), adminController.getUsers);
router.patch('/users/:id', protect, requirePermission('admin:users.update'), adminController.updateUser);

router.get('/skills', protect, requirePermission('admin:skills.read'), adminController.getSkills);
router.patch('/skills/:id', protect, requirePermission('admin:skills.update'), adminController.updateSkill);

router.get('/bookings', protect, requirePermission('admin:bookings.read'), adminController.getBookings);

router.get('/transactions', protect, requirePermission('admin:payments.read'), adminController.getTransactions);
router.get('/payments', protect, requirePermission('admin:payments.read'), adminController.getPayments);

router.post('/wallets/:userId/adjust', protect, requireAdmin, requirePermission('admin:payments.adjust'), adminController.adjustUserWallet);

router.get('/plans', protect, requirePermission('admin:plans.read'), adminController.getPlans);
router.post('/plans', protect, requirePermission('admin:plans.update'), adminController.createPlan);
router.put('/plans/:id', protect, requirePermission('admin:plans.update'), adminController.updatePlan);

router.get('/audit-logs', protect, requirePermission('admin:audit.read'), adminController.getAuditLogs);

router.get('/settings', protect, requirePermission('admin:stats.read'), adminController.getSettings);
router.put('/settings', protect, requireAdmin, requirePermission('admin:plans.update'), adminController.updateSettings);

module.exports = router;

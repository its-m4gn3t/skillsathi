const express = require('express');
const { protect } = require('../middlewares/auth');
const { requirePermission, requireAdmin } = require('../middlewares/role');
const adminController = require('../controllers/adminController');
const supportController = require('../controllers/supportController');

const router = express.Router();

router.get('/stats', protect, requirePermission('admin:stats.read'), adminController.getStats);

router.get('/users', protect, requirePermission('admin:users.read'), adminController.getUsers);
router.post('/users', protect, requirePermission('admin:users.create'), adminController.createUser);
router.get('/users/:id', protect, requirePermission('admin:users.read'), adminController.getUserDetails);
router.patch('/users/:id', protect, requirePermission('admin:users.update'), adminController.updateUser);
router.delete('/users/:id', protect, requirePermission('admin:users.delete'), adminController.deleteUser);

router.get('/skills', protect, requirePermission('admin:skills.read'), adminController.getSkills);
router.patch('/skills/:id', protect, requirePermission('admin:skills.update'), adminController.updateSkill);

router.get('/bookings', protect, requirePermission('admin:bookings.read'), adminController.getBookings);

router.get('/transactions', protect, requirePermission('admin:payments.read'), adminController.getTransactions);
router.get('/payments', protect, requirePermission('admin:payments.read'), adminController.getPayments);

router.post('/wallets/:userId/adjust', protect, requireAdmin, requirePermission('admin:payments.adjust'), adminController.adjustUserWallet);
router.post('/wallets/:userId/mint', protect, adminController.mintUserWallet);

router.get('/support/threads', protect, requirePermission('admin:users.read'), supportController.listThreads);
router.get('/support/threads/:userId', protect, requirePermission('admin:users.read'), supportController.getThread);
router.post('/support/threads/:userId/messages', protect, requirePermission('admin:users.read'), supportController.sendAdminReply);
router.post('/support/threads/:userId/points', protect, requirePermission('admin:payments.adjust'), supportController.loadPoints);

router.get('/plans', protect, requirePermission('admin:plans.read'), adminController.getPlans);
router.post('/plans', protect, requirePermission('admin:plans.update'), adminController.createPlan);
router.put('/plans/:id', protect, requirePermission('admin:plans.update'), adminController.updatePlan);

router.get('/audit-logs', protect, requirePermission('admin:audit.read'), adminController.getAuditLogs);

router.get('/settings', protect, requirePermission('admin:stats.read'), adminController.getSettings);
router.put('/settings', protect, requireAdmin, requirePermission('admin:plans.update'), adminController.updateSettings);

module.exports = router;

const express = require('express');
const { getPlans, getBillingMe } = require('../controllers/billingController');
const { getTransactions } = require('../controllers/walletController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.get('/plans', getPlans);
router.get('/me', protect, getBillingMe);
router.get('/transactions', protect, getTransactions);

module.exports = router;

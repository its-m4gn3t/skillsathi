const express = require('express');
const {
  createPointsOrder,
  createBookingOrder,
  createSubscriptionOrder,
  verifyPayment,
  webhookHandler,
} = require('../controllers/paymentController');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');

const router = express.Router();

router.post('/points/order', protect, createPointsOrder);
router.post('/booking/order', protect, authorize('Shishya'), createBookingOrder);
router.post('/subscription/order', protect, createSubscriptionOrder);
router.post('/verify', protect, verifyPayment);
router.post('/webhook', express.raw({ type: 'application/json' }), webhookHandler);

module.exports = router;

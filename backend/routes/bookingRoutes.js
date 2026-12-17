const express = require('express');
const {
  getQuote,
  createBooking,
  getMyBookings,
  getGuruBookings,
  cancelBooking,
  updateBookingStatus,
  verifyPaymentAndUpdateBooking,
} = require('../controllers/bookingController');
const { protect } = require('../middlewares/auth');
const router = express.Router();

router.post('/quote', protect, getQuote);
router.route('/')
  .post(protect, createBooking)
  .get(protect, getMyBookings);
router.get('/guru', protect, getGuruBookings);
router.post('/verify-payment/:id', protect, verifyPaymentAndUpdateBooking);
router.patch('/:id/cancel', protect, cancelBooking);
router.patch('/:id/status', protect, updateBookingStatus);

module.exports = router;

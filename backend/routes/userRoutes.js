const express = require('express');

const {
  updateMe,
  updateLocation,
  getContacts,
  getUserProfile,
} = require('../controllers/userController');
const { protect } = require('../middlewares/auth');
const router = express.Router();

router.get('/contacts', protect, getContacts);
router.patch('/me', protect, updateMe);
router.patch('/me/location', protect, updateLocation);
router.get('/:id', getUserProfile);

module.exports = router;

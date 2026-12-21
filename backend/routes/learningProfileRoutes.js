const express = require('express');
const { protect } = require('../middlewares/auth');
const lc = require('../controllers/learningProfileController');

const router = express.Router();

router.get('/', protect, lc.getProfile);
router.put('/', protect, lc.upsertProfile);
router.delete('/', protect, lc.deleteProfile);

module.exports = router;

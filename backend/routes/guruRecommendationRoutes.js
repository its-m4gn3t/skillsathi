const express = require('express');
const { protect } = require('../middlewares/auth');
const grc = require('../controllers/guruRecommendationController');

const router = express.Router();

router.get('/', protect, grc.recommendGurus);

module.exports = router;

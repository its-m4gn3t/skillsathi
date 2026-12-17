const express = require('express');
const {
  createReview,
  getReviews,
  getReviewsForSkill,
  getGuruAverageRating,
} = require('../controllers/reviewController');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const router = express.Router();

router.get('/my-rating', protect, authorize('Guru'), getGuruAverageRating);
router.get('/', getReviews);
router.get('/skill/:skillId', getReviewsForSkill);
router.post('/', protect, authorize('Shishya'), createReview);

module.exports = router;

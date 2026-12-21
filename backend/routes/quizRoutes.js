const express = require('express');
const { protect } = require('../middlewares/auth');
const qc = require('../controllers/quizController');

const router = express.Router();

router.get('/', protect, qc.listQuizzes);
router.post('/generate', protect, qc.generateQuiz);
router.get('/:id', protect, qc.getQuiz);
router.post('/:id/submit', protect, qc.submitQuiz);

module.exports = router;

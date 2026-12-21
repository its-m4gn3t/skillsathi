const express = require('express');
const { protect } = require('../middlewares/auth');
const lpc = require('../controllers/learningPlanController');

const router = express.Router();

router.get('/', protect, lpc.listPlans);
router.post('/', protect, lpc.createPlan);
router.post('/generate', protect, lpc.generatePlan);
router.put('/:id', protect, lpc.updatePlan);
router.delete('/:id', protect, lpc.deletePlan);

module.exports = router;

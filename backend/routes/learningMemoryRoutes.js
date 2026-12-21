const express = require('express');
const { protect } = require('../middlewares/auth');
const lmc = require('../controllers/learningMemoryController');

const router = express.Router();

router.get('/', protect, lmc.getMemory);
router.put('/', protect, lmc.upsertMemory);
router.delete('/', protect, lmc.deleteMemory);
router.post('/topics', protect, lmc.addTopic);

module.exports = router;

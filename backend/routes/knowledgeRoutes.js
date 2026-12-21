const express = require('express');
const { protect } = require('../middlewares/auth');
const kc = require('../controllers/knowledgeController');

const router = express.Router();

router.get('/', protect, kc.listDocuments);
router.post('/', protect, kc.uploadDocument);
router.get('/search', protect, kc.searchKnowledge);
router.get('/:id', protect, kc.getDocument);
router.delete('/:id', protect, kc.deleteDocument);

module.exports = router;

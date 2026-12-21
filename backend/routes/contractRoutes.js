const express = require('express');
const { protect } = require('../middlewares/auth');
const cc = require('../controllers/contractController');

const router = express.Router();

router.get('/:id', protect, cc.getContractStatus);
router.post('/:id/sign', protect, cc.signContract);

module.exports = router;

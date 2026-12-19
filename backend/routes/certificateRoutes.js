const express = require('express');
const {
  issueCertificate,
  verifyCertificate,
  getMyCertificates,
} = require('../controllers/certificateController');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const router = express.Router();

router.get('/verify/:hash', verifyCertificate);
router.get('/mine', protect, getMyCertificates);
router.post('/issue', protect, authorize('Guru'), issueCertificate);

module.exports = router;

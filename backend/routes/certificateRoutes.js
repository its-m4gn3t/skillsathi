const express = require('express');
const {
  issueCertificate,
  verifyCertificate,
  getMyCertificates,
  downloadCertificate,
  previewCertificate,
} = require('../controllers/certificateController');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const router = express.Router();

router.get('/verify/:hash', verifyCertificate);
router.get('/mine', protect, getMyCertificates);
router.get('/:id/preview', protect, previewCertificate);
router.get('/:id/download', protect, downloadCertificate);
router.post('/issue', protect, authorize('Guru'), issueCertificate);

module.exports = router;

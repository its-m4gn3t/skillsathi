const express = require('express');
const {
  listJobs,
  getJob,
  createJob,
  closeJob,
  applyToJob,
  getJobApplicants,
  getMyApplications,
} = require('../controllers/jobController');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');

const router = express.Router();

router.get('/', listJobs);
router.get('/applications/mine', protect, authorize('Shishya'), getMyApplications);
router.post('/', protect, authorize('Guru', 'Admin'), createJob);
router.get('/:id', getJob);
router.patch('/:id/close', protect, authorize('Guru', 'Admin'), closeJob);
router.post('/:id/apply', protect, authorize('Shishya'), applyToJob);
router.get('/:id/applicants', protect, authorize('Guru', 'Admin'), getJobApplicants);

module.exports = router;

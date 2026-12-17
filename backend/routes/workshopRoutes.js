const express = require('express');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const {
  createWorkshop,
  getAllWorkshops,
  getMyWorkshops,
  getWorkshopById,
  updateWorkshop,
  deleteWorkshop,
  joinWorkshop,
  leaveWorkshop,
  getStudentWorkshops,
  getWorkshopsBySkill,
} = require('../controllers/workshopController');

const router = express.Router();

router.get('/', getAllWorkshops);
router.get('/my', protect, authorize('Guru'), getMyWorkshops);
router.get('/student', protect, getStudentWorkshops);
router.get('/skill/:skillId', protect, getWorkshopsBySkill);

router.post('/', protect, authorize('Guru'), createWorkshop);
router.post('/:id/join', protect, authorize('Shishya', 'Guru'), joinWorkshop);
router.post('/:id/leave', protect, leaveWorkshop);

router.get('/:id', getWorkshopById);
router.put('/:id', protect, authorize('Guru'), updateWorkshop);
router.delete('/:id', protect, authorize('Guru', 'Admin'), deleteWorkshop);

module.exports = router;

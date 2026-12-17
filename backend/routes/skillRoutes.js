const express = require('express');
const {
  createSkill,
  getAllSkills,
  getSkillById,
  updateSkill,
  deleteSkill,
  getMySkills,
  getNearbySkills,
  getSuggestions,
} = require('../controllers/skillController');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const { upload } = require('../config/cloudinary');
const router = express.Router();

router.get('/my-skills', protect, getMySkills);
router.get('/nearby', getNearbySkills);
router.get('/suggestions', getSuggestions);

router.route('/')
  .post(protect, authorize('Guru'), upload.array('media', 5), createSkill)
  .get(getAllSkills);

router.route('/:id')
  .get(getSkillById)
  .put(protect, authorize('Guru', 'Admin'), upload.array('media', 5), updateSkill)
  .delete(protect, authorize('Guru', 'Admin'), deleteSkill);

module.exports = router;

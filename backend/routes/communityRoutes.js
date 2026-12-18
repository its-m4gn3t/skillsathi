const express = require('express');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const community = require('../controllers/communityController');
const qa = require('../controllers/qaController');

const router = express.Router();

// Free classes
router.get('/free-classes', community.listFreeClasses);
router.post('/free-classes', protect, authorize('Guru'), community.createFreeClass);
router.post('/free-classes/:id/join', protect, community.joinFreeClass);

// Q&A with +3 bonus point rewards
router.get('/qa', qa.listSubmissions);
router.post('/qa', protect, qa.createSubmission);

// Challenges
router.get('/challenges', community.listChallenges);
router.post('/challenges', protect, community.createChallenge);

// Project showcase
router.get('/showcase', community.listShowcase);
router.post('/showcase', protect, community.createShowcase);
router.post('/showcase/:id/like', protect, community.toggleShowcaseLike);
router.post('/showcase/:id/comments', protect, community.addShowcaseComment);

// Friends (sishya only)
router.get('/friends', protect, community.listFriends);
router.post('/friends/request', protect, community.requestFriend);
router.post('/friends/respond', protect, community.respondFriend);

// Group chatrooms
router.get('/groups', community.listGroups);
router.post('/groups', protect, community.createGroup);
router.post('/groups/:id/join', protect, community.joinGroup);
router.post('/groups/:id/moderation', protect, community.moderateGroup);

module.exports = router;

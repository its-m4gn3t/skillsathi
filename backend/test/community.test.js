const assert = require('node:assert');
const test = require('node:test');
const mongoose = require('mongoose');

const qa = require('../controllers/qaController');
const community = require('../controllers/communityController');
const QASubmission = require('../models/QASubmission');
const PointTransaction = require('../models/PointTransaction');
const Wallet = require('../models/Wallet');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillsathi_community_test';

const makeUser = (role, name) => ({
  _id: new mongoose.Types.ObjectId(),
  name: name || `${role} User`,
  role,
  status: 'active',
  kyc_status: 'verified',
  permissions: [],
});

const invoke = (controller, req) =>
  new Promise((resolve) => {
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        resolve({ status: this.statusCode, body: payload });
        return this;
      },
    };
    controller({ query: {}, params: {}, body: {}, ...req }, res).catch((error) => {
      resolve({ status: 500, body: { message: error.message } });
    });
  });

const seedUsers = async () => {
  const User = require('../models/User');
  const docs = [
    { name: 'Sishya One', email: 's1@community.test', password: 'password123', role: 'Shishya', kyc_status: 'verified' },
    { name: 'Sishya Two', email: 's2@community.test', password: 'password123', role: 'Shishya', kyc_status: 'verified' },
    { name: 'Guru One', email: 'g1@community.test', password: 'password123', role: 'Guru', kyc_status: 'verified' },
    { name: 'Guru Two', email: 'g2@community.test', password: 'password123', role: 'Guru', kyc_status: 'verified' },
    { name: 'Admin One', email: 'a1@community.test', password: 'password123', role: 'Admin', kyc_status: 'verified' },
  ];
  return User.insertMany(docs);
};

const withDb = (name, fn) => test(name, async (t) => {
  await mongoose.connect(MONGO_URI);
  t.after(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });
  await fn(t);
});

withDb('valid Q&A submission credits +3 bonus points once', async () => {
  const [sishya] = await seedUsers();
  const content = 'Explain the difference between a process and a thread with a practical example in Node.js.';
  const payload = { title: 'Process vs Thread', content };

  const first = await invoke(qa.createSubmission, { user: sishya, body: payload });
  assert.strictEqual(first.status, 201);
  assert.strictEqual(first.body.rewarded, true);
  assert.strictEqual(first.body.pointsAwarded, 3);

  const duplicate = await invoke(qa.createSubmission, { user: sishya, body: payload });
  assert.strictEqual(duplicate.status, 409);
  assert.strictEqual(duplicate.body.code, 'DUPLICATE_QA');

  const wallet = await Wallet.findOne({ user: sishya._id });
  assert.strictEqual(wallet.bonusPoints, 3);
  const rewards = await PointTransaction.find({ user: sishya._id, type: 'qa_reward' });
  assert.strictEqual(rewards.length, 1);
  assert.strictEqual(rewards[0].bucket, 'bonus_points');
  assert.strictEqual(rewards[0].points, 3);

  const submissions = await QASubmission.find({ user: sishya._id });
  assert.strictEqual(submissions.length, 1);
});

withDb('daily cap blocks excess Q&A farming but still allows posting', async () => {
  const [sishya] = await seedUsers();
  const originalCap = process.env.QA_DAILY_REWARD_CAP;
  process.env.QA_DAILY_REWARD_CAP = '1';
  try {
    const first = await invoke(qa.createSubmission, {
      user: sishya,
      body: {
        title: 'Question one',
        content: 'How do closures capture variables in JavaScript and why does that matter for callbacks?',
      },
    });
    assert.strictEqual(first.status, 201);
    assert.strictEqual(first.body.rewarded, true);

    const second = await invoke(qa.createSubmission, {
      user: sishya,
      body: {
        title: 'Question two',
        content: 'What is the event loop in Node.js and how does it schedule timers compared to promises?',
      },
    });
    assert.strictEqual(second.status, 201);
    assert.strictEqual(second.body.rewarded, false);
    assert.strictEqual(second.body.pointsAwarded, 0);

    const wallet = await Wallet.findOne({ user: sishya._id });
    assert.strictEqual(wallet.bonusPoints, 3);
    const count = await QASubmission.countDocuments({ user: sishya._id });
    assert.strictEqual(count, 2);
  } finally {
    if (originalCap === undefined) delete process.env.QA_DAILY_REWARD_CAP;
    else process.env.QA_DAILY_REWARD_CAP = originalCap;
  }
});

withDb('friend requests are 403 when either participant is not sishya', async () => {
  const [sishyaOne, sishyaTwo, guruOne] = await seedUsers();

  const guruSender = await invoke(community.requestFriend, { user: guruOne, body: { to: String(sishyaOne._id) } });
  assert.strictEqual(guruSender.status, 403);
  assert.strictEqual(guruSender.body.code, 'FRIENDS_SISHYA_ONLY');

  const guruRecipient = await invoke(community.requestFriend, { user: sishyaOne, body: { to: String(guruOne._id) } });
  assert.strictEqual(guruRecipient.status, 403);
  assert.strictEqual(guruRecipient.body.code, 'FRIENDS_SISHYA_ONLY');

  const ok = await invoke(community.requestFriend, { user: sishyaOne, body: { to: String(sishyaTwo._id) } });
  assert.strictEqual(ok.status, 201);
});

withDb('group creation fails without a valid guru admin', async () => {
  const [sishya, , guruOne] = await seedUsers();

  const shishyaAdmin = await invoke(community.createGroup, {
    user: sishya,
    body: { name: 'Bad room', admin_guru_id: String(sishya._id) },
  });
  assert.strictEqual(shishyaAdmin.status, 403);
  assert.strictEqual(shishyaAdmin.body.code, 'ADMIN_GURU_REQUIRED');

  const guruAdmin = await invoke(community.createGroup, {
    user: guruOne,
    body: { name: 'Good room' },
  });
  assert.strictEqual(guruAdmin.status, 201);
  assert.strictEqual(String(guruAdmin.body.room.admin_guru_id), String(guruOne._id));
});

withDb('only admin_guru_id or platform admin can moderate a group room', async () => {
  const [sishya, , guruOne, guruTwo, admin] = await seedUsers();

  const created = await invoke(community.createGroup, {
    user: guruOne,
    body: { name: 'Moderation room' },
  });
  const roomId = String(created.body.room._id);

  await invoke(community.joinGroup, { user: sishya, params: { id: roomId } });
  await invoke(community.joinGroup, { user: guruTwo, params: { id: roomId } });

  const otherGuru = await invoke(community.moderateGroup, {
    user: guruTwo,
    params: { id: roomId },
    body: { action: 'pin', message: 'hijack' },
  });
  assert.strictEqual(otherGuru.status, 403);
  assert.strictEqual(otherGuru.body.code, 'FORBIDDEN_MODERATION');

  const memberMute = await invoke(community.moderateGroup, {
    user: sishya,
    params: { id: roomId },
    body: { action: 'mute', userId: String(guruTwo._id) },
  });
  assert.strictEqual(memberMute.status, 403);

  const ownerPin = await invoke(community.moderateGroup, {
    user: guruOne,
    params: { id: roomId },
    body: { action: 'pin', message: 'Welcome to the room' },
  });
  assert.strictEqual(ownerPin.status, 200);
  assert.strictEqual(ownerPin.body.room.pinnedMessage, 'Welcome to the room');

  const platformAdminClose = await invoke(community.moderateGroup, {
    user: admin,
    params: { id: roomId },
    body: { action: 'close' },
  });
  assert.strictEqual(platformAdminClose.status, 200);
  assert.strictEqual(platformAdminClose.body.room.status, 'closed');
});

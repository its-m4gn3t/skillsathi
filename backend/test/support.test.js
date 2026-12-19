const assert = require('node:assert');
const test = require('node:test');
const mongoose = require('mongoose');

const support = require('../controllers/supportController');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const PointTransaction = require('../models/PointTransaction');
const Message = require('../models/Message');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillsathi_support_test';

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

test('support chat and admin point load', async (t) => {
  await mongoose.connect(MONGO_URI);
  t.after(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });

  const adminUser = await User.create({
    name: 'Admin One', email: 'admin@support.test', password: 'password123', role: 'Admin',
  });
  const learner = await User.create({
    name: 'Learner One', email: 'learner@support.test', password: 'password123', role: 'Shishya',
  });
  const adminActor = { _id: adminUser._id, id: String(adminUser._id), role: 'Admin' };
  const userActor = { _id: learner._id, id: String(learner._id), role: 'Shishya' };

  const empty = await invoke(support.sendMyMessage, { user: userActor, body: { content: '  ' } });
  assert.strictEqual(empty.status, 400);

  const sent = await invoke(support.sendMyMessage, {
    user: userActor,
    body: { content: 'Hi admin, please load 200 points.' },
  });
  assert.strictEqual(sent.status, 201);
  assert.strictEqual(String(sent.body.message.sender), String(learner._id));

  const myChat = await invoke(support.getMyChat, { user: userActor });
  assert.strictEqual(myChat.status, 200);
  assert.strictEqual(String(myChat.body.admin._id), String(adminUser._id));
  assert.strictEqual(myChat.body.messages.length, 1);

  const threads = await invoke(support.listThreads, { user: adminActor });
  assert.strictEqual(threads.status, 200);
  assert.strictEqual(threads.body.threads.length, 1);
  assert.strictEqual(threads.body.threads[0].user.name, 'Learner One');
  assert.strictEqual(threads.body.threads[0].unreadCount, 1);
  assert.strictEqual(threads.body.threads[0].balancePoints, 0);

  const thread = await invoke(support.getThread, { user: adminActor, params: { userId: String(learner._id) } });
  assert.strictEqual(thread.status, 200);
  assert.strictEqual(thread.body.messages.length, 1);

  const reply = await invoke(support.sendAdminReply, {
    user: adminActor,
    params: { userId: String(learner._id) },
    body: { content: 'Sure, loading now.' },
  });
  assert.strictEqual(reply.status, 201);

  const badPoints = await invoke(support.loadPoints, {
    user: adminActor,
    params: { userId: String(learner._id) },
    body: { points: -5 },
  });
  assert.strictEqual(badPoints.status, 400);

  const loaded = await invoke(support.loadPoints, {
    user: adminActor,
    params: { userId: String(learner._id) },
    body: { points: 200, note: 'Cash payment' },
  });
  assert.strictEqual(loaded.status, 201);
  assert.strictEqual(loaded.body.balancePoints, 200);
  assert.ok(loaded.body.message.content.includes('200 points'));

  const wallet = await Wallet.findOne({ user: learner._id });
  assert.strictEqual(wallet.balancePoints, 200);
  const tx = await PointTransaction.findOne({ user: learner._id, type: 'topup' });
  assert.ok(tx);
  assert.strictEqual(tx.points, 200);

  const after = await invoke(support.getThread, { user: adminActor, params: { userId: String(learner._id) } });
  assert.strictEqual(after.status, 200);
  assert.strictEqual(after.body.balancePoints, 200);
  assert.strictEqual(after.body.messages.length, 3);

  const threadsAfter = await invoke(support.listThreads, { user: adminActor });
  assert.strictEqual(threadsAfter.body.threads[0].unreadCount, 0);

  const total = await Message.countDocuments({});
  assert.strictEqual(total, 3);
});

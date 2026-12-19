const assert = require('node:assert');
const test = require('node:test');
const mongoose = require('mongoose');

const admin = require('../controllers/adminController');
const User = require('../models/User');
const Wallet = require('../models/Wallet');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillsathi_admin_test';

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

const withDb = (name, fn) => test(name, async (t) => {
  await mongoose.connect(MONGO_URI);
  t.after(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });
  await fn(t);
});

withDb('admin user CRUD: create, read details, update, delete', async () => {
  const adminUser = await User.create({
    name: 'Admin One', email: 'admin@admin.test', password: 'password123', role: 'Admin', kyc_status: 'verified',
  });
  const actor = { _id: adminUser._id, id: String(adminUser._id), role: 'Admin' };

  const created = await invoke(admin.createUser, {
    user: actor,
    body: {
      name: 'Guru New', email: 'Guru.New@admin.test', password: 'password123',
      role: 'Guru', phone: '+977 9800000000', bio: 'Teaches React',
    },
  });
  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.body.user.email, 'guru.new@admin.test');
  assert.strictEqual(created.body.user.role, 'Guru');
  assert.strictEqual(created.body.user.kyc_status, 'pending');
  assert.strictEqual(created.body.user.password, undefined);

  const id = created.body.user._id;

  const duplicate = await invoke(admin.createUser, {
    user: actor,
    body: { name: 'Copy', email: 'guru.new@admin.test', password: 'password123', role: 'Guru' },
  });
  assert.strictEqual(duplicate.status, 400);

  const weak = await invoke(admin.createUser, {
    user: actor,
    body: { name: '', email: 'bad-email', password: '123' },
  });
  assert.strictEqual(weak.status, 400);

  const listed = await invoke(admin.getUsers, { user: actor, query: { role: 'Guru', q: 'guru.new' } });
  assert.strictEqual(listed.status, 200);
  assert.strictEqual(listed.body.total, 1);

  const details = await invoke(admin.getUserDetails, { user: actor, params: { id } });
  assert.strictEqual(details.status, 200);
  assert.strictEqual(details.body.user.name, 'Guru New');
  assert.strictEqual(details.body.record.counts.bookings, 0);
  assert.strictEqual(details.body.record.wallet.balancePoints, 0);

  const updated = await invoke(admin.updateUser, {
    user: actor,
    params: { id },
    body: { name: 'Guru Updated', kyc_status: 'verified', status: 'suspended', email: 'guru.updated@admin.test' },
  });
  assert.strictEqual(updated.status, 200);
  assert.strictEqual(updated.body.user.name, 'Guru Updated');
  assert.strictEqual(updated.body.user.kyc_status, 'verified');
  assert.strictEqual(updated.body.user.status, 'suspended');

  const badKyc = await invoke(admin.updateUser, { user: actor, params: { id }, body: { kyc_status: 'nope' } });
  assert.strictEqual(badKyc.status, 400);

  const selfDelete = await invoke(admin.deleteUser, { user: actor, params: { id: String(adminUser._id) } });
  assert.strictEqual(selfDelete.status, 400);

  const removed = await invoke(admin.deleteUser, { user: actor, params: { id } });
  assert.strictEqual(removed.status, 200);
  assert.strictEqual(removed.body.success, true);

  const gone = await invoke(admin.getUserDetails, { user: actor, params: { id } });
  assert.strictEqual(gone.status, 404);

  const wallet = await Wallet.findOne({ user: id });
  assert.strictEqual(wallet, null);
});

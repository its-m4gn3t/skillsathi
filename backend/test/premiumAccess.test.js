const assert = require('node:assert');
const test = require('node:test');
const mongoose = require('mongoose');

const User = require('../models/User');
const Certificate = require('../models/Certificate');
const Subscription = require('../models/Subscription');
const certificates = require('../controllers/certificateController');
const { isPremiumActive } = require('../services/premiumAccess');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillsathi_premium_test';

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
    controller({ params: {}, body: {}, ...req }, res, (err) => {
      resolve({ status: 500, body: { message: err?.message || 'error', code: err?.code } });
    }).catch((error) => {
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

const seed = async () => {
  const guru = await User.create({ name: 'Guru One', email: 'guru@premium.test', password: 'password123', role: 'Guru', kyc_status: 'verified' });
  const learner = await User.create({ name: 'Learner One', email: 'learner@premium.test', password: 'password123', role: 'Shishya', kyc_status: 'verified' });
  const other = await User.create({ name: 'Other User', email: 'other@premium.test', password: 'password123', role: 'Shishya', kyc_status: 'verified' });
  const cert = await Certificate.create({
    shishya: learner._id,
    guru: guru._id,
    certificateUrl: 'https://example.com/cert.pdf',
    verificationCode: 'verifycode1234567890',
    credentialHash: 'a'.repeat(32),
  });
  return { guru, learner, other, cert };
};

withDb('free user can preview and verify but cannot download', async () => {
  const { learner, cert } = await seed();

  const preview = await invoke(certificates.previewCertificate, {
    user: learner,
    params: { id: cert.credentialHash },
  });
  assert.strictEqual(preview.status, 200);
  assert.strictEqual(preview.body.premium, false);
  assert.strictEqual(preview.body.canDownload, false);

  const download = await invoke(certificates.downloadCertificate, {
    user: learner,
    params: { id: cert.credentialHash },
  });
  assert.strictEqual(download.status, 403);
  assert.strictEqual(download.body.code, 'PREMIUM_REQUIRED');

  const verify = await invoke(certificates.verifyCertificate, {
    params: { hash: cert.credentialHash },
  });
  assert.strictEqual(verify.status, 200);
  assert.strictEqual(verify.body.valid, true);
});

withDb('premium user can download certificate', async () => {
  const { learner, cert } = await seed();
  await Subscription.create({
    user: learner._id,
    planCode: 'premium',
    status: 'active',
    billingInterval: 'yearly',
    startedAt: new Date(),
    expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
  });

  const download = await invoke(certificates.downloadCertificate, {
    user: learner,
    params: { id: cert.credentialHash },
  });
  assert.strictEqual(download.status, 200);
  assert.strictEqual(download.body.downloadUrl, 'https://example.com/cert.pdf');
});

withDb('expired membership cannot download', async () => {
  const { learner, cert } = await seed();
  await Subscription.create({
    user: learner._id,
    planCode: 'premium',
    status: 'active',
    billingInterval: 'yearly',
    startedAt: new Date(Date.now() - 400 * 24 * 3600 * 1000),
    expiresAt: new Date(Date.now() - 30 * 24 * 3600 * 1000),
  });

  const active = await isPremiumActive(learner._id);
  assert.strictEqual(active, false);

  const download = await invoke(certificates.downloadCertificate, {
    user: learner,
    params: { id: cert.credentialHash },
  });
  assert.strictEqual(download.status, 403);
  assert.strictEqual(download.body.code, 'PREMIUM_REQUIRED');
});

withDb('renewed membership can download again', async () => {
  const { learner, cert } = await seed();
  await Subscription.create({
    user: learner._id,
    planCode: 'premium',
    status: 'active',
    billingInterval: 'yearly',
    startedAt: new Date(Date.now() - 400 * 24 * 3600 * 1000),
    expiresAt: new Date(Date.now() - 30 * 24 * 3600 * 1000),
  });
  await Subscription.create({
    user: learner._id,
    planCode: 'premium',
    status: 'active',
    billingInterval: 'yearly',
    startedAt: new Date(),
    expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
  });

  const download = await invoke(certificates.downloadCertificate, {
    user: learner,
    params: { id: cert.credentialHash },
  });
  assert.strictEqual(download.status, 200);
});

withDb('another learner cannot download the certificate', async () => {
  const { learner, other, cert } = await seed();
  await Subscription.create({
    user: other._id,
    planCode: 'premium',
    status: 'active',
    billingInterval: 'yearly',
    startedAt: new Date(),
    expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
  });

  const download = await invoke(certificates.downloadCertificate, {
    user: other,
    params: { id: cert.credentialHash },
  });
  assert.strictEqual(download.status, 403);
  assert.strictEqual(download.body.code, 'FORBIDDEN');
});

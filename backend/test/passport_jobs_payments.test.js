const assert = require('node:assert');
const test = require('node:test');
const crypto = require('node:crypto');
const mongoose = require('mongoose');

const User = require('../models/User');
const Skill = require('../models/Skill');
const Wallet = require('../models/Wallet');
const PointTransaction = require('../models/PointTransaction');
const Payment = require('../models/Payment');
const Certificate = require('../models/Certificate');
const Job = require('../models/Job');

const certificates = require('../controllers/certificateController');
const nepalPayments = require('../controllers/nepalPaymentController');
const jobs = require('../controllers/jobController');
const { signCredential } = require('../utils/passport');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillsathi_features_test';

const makeRes = (resolve) => ({
  statusCode: 200,
  body: null,
  redirectUrl: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    resolve({ status: this.statusCode, body: payload });
    return this;
  },
  redirect(url) {
    this.redirectUrl = url;
    resolve({ status: this.statusCode, redirect: url });
    return this;
  },
});

const invoke = (controller, req) =>
  new Promise((resolve) => {
    const res = makeRes(resolve);
    const fullReq = {
      query: {},
      params: {},
      body: {},
      protocol: 'https',
      get: (name) => (name === 'host' ? 'api.test' : undefined),
      ...req,
    };
    controller(fullReq, res).catch((error) => {
      resolve({ status: 500, body: { message: error.message } });
    });
  });

const withFetch = async (impl, fn) => {
  const original = global.fetch;
  global.fetch = impl;
  try {
    return await fn();
  } finally {
    global.fetch = original;
  }
};

test('passport, nepal payments and jobs', async (t) => {
  await mongoose.connect(MONGO_URI);
  t.after(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });

  const guru = await User.create({
    name: 'Guru One', email: 'guru@features.test', password: 'password123', role: 'Guru',
  });
  const shishya1 = await User.create({
    name: 'Learner One', email: 'learner1@features.test', password: 'password123', role: 'Shishya',
  });
  const shishya2 = await User.create({
    name: 'Learner Two', email: 'learner2@features.test', password: 'password123', role: 'Shishya',
  });
  const skill = await Skill.create({
    guru: guru._id, title: 'Ethical Hacking', description: 'Test skill', hourlyRate: 500,
  });

  const guruActor = { _id: guru._id, id: String(guru._id), role: 'Guru' };
  const learner1Actor = { _id: shishya1._id, id: String(shishya1._id), role: 'Shishya' };
  const learner2Actor = { _id: shishya2._id, id: String(shishya2._id), role: 'Shishya' };

  await t.test('passport: issue, hash and public verify', async () => {
    const issued = await invoke(certificates.issueCertificate, {
      user: guruActor,
      body: { shishya: String(shishya1._id), skill: String(skill._id), score: 92 },
    });
    assert.strictEqual(issued.status, 201);
    const cert = issued.body;
    assert.ok(cert.credentialHash && cert.credentialHash.length === 64);

    const expected = signCredential({
      userId: shishya1._id,
      skillId: skill._id,
      score: 92,
      issuedAt: cert.issueDate,
    });
    assert.strictEqual(cert.credentialHash, expected);

    const verified = await invoke(certificates.verifyCertificate, {
      params: { hash: cert.credentialHash },
    });
    assert.strictEqual(verified.status, 200);
    assert.strictEqual(verified.body.valid, true);
    assert.strictEqual(verified.body.certificate.shishya.name, 'Learner One');
    assert.strictEqual(verified.body.certificate.skill.title, 'Ethical Hacking');
    assert.strictEqual(verified.body.certificate.score, 92);

    const missing = await invoke(certificates.verifyCertificate, {
      params: { hash: 'a'.repeat(64) },
    });
    assert.strictEqual(missing.status, 404);
    assert.strictEqual(missing.body.valid, false);

    const mine = await invoke(certificates.getMyCertificates, { user: learner1Actor });
    assert.strictEqual(mine.status, 200);
    assert.strictEqual(mine.body.items.length, 1);
    assert.strictEqual(mine.body.items[0].credentialHash, cert.credentialHash);
  });

  await t.test('esewa: signed initiate, server status check, idempotent credit', async () => {
    process.env.ESEWA_PRODUCT_CODE = 'EPAYTEST';
    process.env.ESEWA_SECRET_KEY = 'esewa-test-secret';
    process.env.ESEWA_BASE_URL = 'https://esewa.test';
    process.env.CLIENT_URL = 'http://client.test';

    const initiated = await invoke(nepalPayments.initiateEsewaPoints, {
      user: learner1Actor,
      body: { amountInr: 200 },
    });
    assert.strictEqual(initiated.status, 201);
    const { fields, formUrl } = initiated.body;
    assert.strictEqual(formUrl, 'https://esewa.test/api/epay/main/v2/form');
    assert.strictEqual(fields.total_amount, '200.00');
    const message = `total_amount=${fields.total_amount},transaction_uuid=${fields.transaction_uuid},product_code=EPAYTEST`;
    const expectedSig = crypto.createHmac('sha256', 'esewa-test-secret').update(message).digest('base64');
    assert.strictEqual(fields.signature, expectedSig);

    const payload = Buffer.from(JSON.stringify({
      transaction_code: 'trx',
      status: 'COMPLETE',
      total_amount: '200.00',
      transaction_uuid: fields.transaction_uuid,
      product_code: 'EPAYTEST',
    })).toString('base64');

    let statusCalls = 0;
    await withFetch(async (url) => {
      statusCalls += 1;
      assert.ok(String(url).startsWith('https://esewa.test/api/epay/transaction/status/'));
      return {
        ok: true,
        json: async () => ({
          status: 'COMPLETE',
          total_amount: '200.00',
          transaction_uuid: fields.transaction_uuid,
          ref_id: 'esewa-ref-1',
        }),
      };
    }, async () => {
      const first = await invoke(nepalPayments.esewaCallback, { query: { data: payload } });
      assert.strictEqual(first.status, 200);
      assert.strictEqual(first.redirect, 'http://client.test/wallet?topup=success');
      const second = await invoke(nepalPayments.esewaCallback, { query: { data: payload } });
      assert.strictEqual(second.redirect, 'http://client.test/wallet?topup=success');
    });

    assert.strictEqual(statusCalls, 1);
    const wallet = await Wallet.findOne({ user: shishya1._id });
    assert.strictEqual(wallet.balancePoints, 200);
    const txCount = await PointTransaction.countDocuments({ user: shishya1._id, idempotencyKey: /^payment:/ });
    assert.strictEqual(txCount, 1);
    const payment = await Payment.findOne({ provider: 'esewa', providerOrderId: fields.transaction_uuid });
    assert.strictEqual(payment.status, 'paid');
    assert.strictEqual(payment.providerPaymentId, 'esewa-ref-1');

    // A pending status must not credit points.
    const rejected = await invoke(nepalPayments.initiateEsewaPoints, {
      user: learner2Actor,
      body: { amountInr: 150 },
    });
    const rejectedPayload = Buffer.from(JSON.stringify({
      total_amount: '150.00', transaction_uuid: rejected.body.fields.transaction_uuid, product_code: 'EPAYTEST',
    })).toString('base64');
    await withFetch(async () => ({
      ok: true,
      json: async () => ({
        status: 'PENDING',
        total_amount: '150.00',
        transaction_uuid: rejected.body.fields.transaction_uuid,
      }),
    }), async () => {
      const result = await invoke(nepalPayments.esewaCallback, { query: { data: rejectedPayload } });
      assert.strictEqual(result.redirect, 'http://client.test/wallet?topup=failed');
    });
    const rejectedWallet = await Wallet.findOne({ user: shishya2._id });
    assert.ok(!rejectedWallet || rejectedWallet.balancePoints === 0);
  });

  await t.test('khalti: initiate, lookup check, idempotent credit', async () => {
    process.env.KHALTI_SECRET_KEY = 'khalti-test-secret';
    process.env.KHALTI_BASE_URL = 'https://khalti.test/api/v2';
    process.env.CLIENT_URL = 'http://client.test';

    let initiateBody = null;
    const initiated = await withFetch(async (url, options) => {
      assert.strictEqual(url, 'https://khalti.test/api/v2/epayment/initiate/');
      assert.strictEqual(options.headers.Authorization, 'key khalti-test-secret');
      initiateBody = JSON.parse(options.body);
      return {
        ok: true,
        json: async () => ({ pidx: 'pidx-abc', payment_url: 'https://khalti.test/pay/pidx-abc' }),
      };
    }, () => invoke(nepalPayments.initiateKhaltiPoints, {
      user: learner2Actor,
      body: { amountInr: 150 },
    }));

    assert.strictEqual(initiated.status, 201);
    assert.strictEqual(initiated.body.paymentUrl, 'https://khalti.test/pay/pidx-abc');
    assert.strictEqual(initiateBody.amount, 15000);
    assert.strictEqual(initiateBody.website_url, 'http://client.test');
    assert.strictEqual(initiateBody.return_url, 'https://api.test/api/payments/khalti/callback');

    let lookupCalls = 0;
    await withFetch(async (url, options) => {
      lookupCalls += 1;
      assert.strictEqual(url, 'https://khalti.test/api/v2/epayment/lookup/');
      assert.strictEqual(JSON.parse(options.body).pidx, 'pidx-abc');
      return {
        ok: true,
        json: async () => ({
          pidx: 'pidx-abc',
          status: 'Completed',
          refunded: false,
          total_amount: 15000,
          transaction_id: 'khalti-trx-1',
        }),
      };
    }, async () => {
      const first = await invoke(nepalPayments.khaltiCallback, { query: { pidx: 'pidx-abc' } });
      assert.strictEqual(first.redirect, 'http://client.test/wallet?topup=success');
      const second = await invoke(nepalPayments.khaltiCallback, { query: { pidx: 'pidx-abc' } });
      assert.strictEqual(second.redirect, 'http://client.test/wallet?topup=success');
    });

    assert.strictEqual(lookupCalls, 1);
    const wallet = await Wallet.findOne({ user: shishya2._id });
    assert.strictEqual(wallet.balancePoints, 150);
    const txCount = await PointTransaction.countDocuments({ user: shishya2._id, idempotencyKey: /^payment:/ });
    assert.strictEqual(txCount, 1);
    const payment = await Payment.findOne({ provider: 'khalti', providerOrderId: 'pidx-abc' });
    assert.strictEqual(payment.status, 'paid');
    assert.strictEqual(payment.providerPaymentId, 'khalti-trx-1');

    // Wrong amount from lookup must not credit.
    const other = await withFetch(async () => ({
      ok: true,
      json: async () => ({ pidx: 'pidx-other', payment_url: 'https://khalti.test/pay/other' }),
    }), () => invoke(nepalPayments.initiateKhaltiPoints, {
      user: shishya1._id,
      body: { amountInr: 100 },
    }));
    assert.strictEqual(other.status, 201);
    await withFetch(async () => ({
      ok: true,
      json: async () => ({
        pidx: 'pidx-other', status: 'Completed', refunded: false, total_amount: 9999, transaction_id: 'x',
      }),
    }), async () => {
      const result = await invoke(nepalPayments.khaltiCallback, { query: { pidx: 'pidx-other' } });
      assert.strictEqual(result.redirect, 'http://client.test/wallet?topup=failed');
    });
    const wallet1 = await Wallet.findOne({ user: shishya1._id });
    assert.strictEqual(wallet1.balancePoints, 200);
  });

  await t.test('jobs: post, apply and rank applicants by passport', async () => {
    const created = await invoke(jobs.createJob, {
      user: guruActor,
      body: {
        title: 'Junior Security Analyst',
        company: 'Test Co',
        description: 'Help us review alerts and write clear reports for clients.',
        skills: ['Ethical Hacking', 'Linux'],
        type: 'Full-time',
      },
    });
    assert.strictEqual(created.status, 201);
    const jobId = String(created.body.job._id);
    assert.deepStrictEqual(created.body.job.skills, ['ethical hacking', 'linux']);

    const invalid = await invoke(jobs.createJob, {
      user: guruActor,
      body: { title: 'x', description: 'short', skills: [] },
    });
    assert.strictEqual(invalid.status, 400);

    const listed = await invoke(jobs.listJobs, { query: { skill: 'linux' } });
    assert.strictEqual(listed.status, 200);
    assert.strictEqual(listed.body.items.length, 1);

    const apply1 = await invoke(jobs.applyToJob, {
      user: learner1Actor,
      params: { id: jobId },
      body: { note: 'I have a certificate.' },
    });
    assert.strictEqual(apply1.status, 201);
    const duplicate = await invoke(jobs.applyToJob, {
      user: learner1Actor,
      params: { id: jobId },
      body: {},
    });
    assert.strictEqual(duplicate.status, 409);
    const apply2 = await invoke(jobs.applyToJob, {
      user: learner2Actor,
      params: { id: jobId },
      body: { note: 'No certificate yet.' },
    });
    assert.strictEqual(apply2.status, 201);

    const ranked = await invoke(jobs.getJobApplicants, {
      user: guruActor,
      params: { id: jobId },
    });
    assert.strictEqual(ranked.status, 200);
    assert.strictEqual(ranked.body.applicants.length, 2);
    assert.strictEqual(ranked.body.applicants[0].applicant.name, 'Learner One');
    assert.strictEqual(ranked.body.applicants[0].rank, 1);
    assert.ok(ranked.body.applicants[0].matchedSkills.includes('ethical hacking'));
    assert.ok(ranked.body.applicants[0].passportScore > ranked.body.applicants[1].passportScore);
    assert.strictEqual(ranked.body.applicants[1].passportScore, 0);

    const notOwner = await invoke(jobs.getJobApplicants, {
      user: { _id: new mongoose.Types.ObjectId(), id: String(new mongoose.Types.ObjectId()), role: 'Guru' },
      params: { id: jobId },
    });
    assert.strictEqual(notOwner.status, 403);

    const closed = await invoke(jobs.closeJob, { user: guruActor, params: { id: jobId } });
    assert.strictEqual(closed.status, 200);
    assert.strictEqual(closed.body.job.status, 'closed');
    const applyClosed = await invoke(jobs.applyToJob, {
      user: learner2Actor,
      params: { id: jobId },
      body: {},
    });
    assert.strictEqual(applyClosed.status, 400);

    const stillThere = await Job.findById(jobId);
    assert.ok(stillThere);
    assert.ok(await Certificate.countDocuments({ shishya: shishya1._id }) >= 1);
  });
});

const assert = require('node:assert/strict');
const { requireAdmin } = require('../middlewares/role');

const run = (middleware, user) => new Promise((resolve) => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      resolve({ status: this.statusCode, body });
      return this;
    },
  };
  middleware({ user }, res, () => resolve({ status: 'next' }));
});

(async () => {
  const admin = await run(requireAdmin, { role: 'Admin', permissions: [] });
  assert.equal(admin.status, 'next', 'Admin must be allowed through');

  const guruWithWildcard = await run(requireAdmin, {
    role: 'Guru',
    permissions: ['*'],
  });
  assert.equal(guruWithWildcard.status, 403, 'Permission overrides must not grant point management');
  assert.match(guruWithWildcard.body.message, /administrators/i);

  const shishyaWithAdjust = await run(requireAdmin, {
    role: 'Shishya',
    permissions: ['admin:payments.adjust'],
  });
  assert.equal(shishyaWithAdjust.status, 403, 'Explicit adjust permission must not be enough');

  const anonymous = await run(requireAdmin, null);
  assert.equal(anonymous.status, 401, 'Unauthenticated requests must be rejected');

  console.log('adminOnlyPoints: 4 assertions passed');
})().catch((error) => {
  console.error('adminOnlyPoints FAILED:', error.message);
  process.exit(1);
});

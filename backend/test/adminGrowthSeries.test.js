const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../models/User');
const { buildUserGrowthSeries } = require('../controllers/adminController');

const MONTHS = [
  { key: '2026-10', start: new Date('2026-10-01T00:00:00Z'), end: new Date('2026-11-01T00:00:00Z') },
  { key: '2026-11', start: new Date('2026-11-01T00:00:00Z'), end: new Date('2026-12-01T00:00:00Z') },
  { key: '2026-12', start: new Date('2026-12-01T00:00:00Z'), end: new Date('2027-01-01T00:00:00Z') },
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillsathi');
  try {
    const series = await buildUserGrowthSeries(MONTHS);
    assert.equal(series.length, MONTHS.length, 'one row per month window');
    assert.deepEqual(series.map((row) => row.month), MONTHS.map((month) => month.key));

    let previousTotal = 0;
    for (const row of series) {
      for (const field of ['gurus', 'shishyas', 'newUsers', 'totalUsers']) {
        assert.ok(Number.isFinite(row[field]) && row[field] >= 0, `${field} must be a non-negative number`);
      }
      assert.ok(row.newUsers >= row.gurus + row.shishyas, 'newUsers includes gurus and shishyas');
      assert.ok(row.totalUsers >= previousTotal, 'cumulative total must not decrease');
      previousTotal = row.totalUsers;
    }

    const expectedFinal = await User.countDocuments({ createdAt: { $lt: MONTHS[MONTHS.length - 1].end } });
    assert.equal(series[series.length - 1].totalUsers, expectedFinal, 'final total matches all users in range');
    console.log('adminGrowthSeries: assertions passed', JSON.stringify(series));
  } finally {
    await mongoose.disconnect();
  }
})().catch((error) => {
  console.error('adminGrowthSeries FAILED:', error.message);
  process.exit(1);
});

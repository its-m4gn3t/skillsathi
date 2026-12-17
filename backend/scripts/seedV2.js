const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const { ensureSeedData } = require('../utils/settings');

const args = process.argv.slice(2);

const readArg = (name) => {
  const prefix = `--${name}=`;
  const inline = args.find((arg) => arg.startsWith(prefix));
  if (inline) return inline.slice(prefix.length);
  const index = args.indexOf(`--${name}`);
  if (index !== -1 && args[index + 1] && !args[index + 1].startsWith('--')) {
    return args[index + 1];
  }
  return undefined;
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ensureAdmin = async () => {
  const email = (readArg('email') || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = readArg('password') || process.env.ADMIN_PASSWORD || '';
  const name = (readArg('name') || process.env.ADMIN_NAME || 'Admin').trim() || 'Admin';

  if (!email && !password) return 'skipped (no ADMIN_EMAIL/ADMIN_PASSWORD)';
  if (!email || !password) return 'skipped (both ADMIN_EMAIL and ADMIN_PASSWORD are required)';
  if (password.length < 6) return 'skipped (ADMIN_PASSWORD must be at least 6 characters)';

  const existing = await User.findOne({
    email: new RegExp(`^${escapeRegex(email)}$`, 'i'),
  });

  if (existing) {
    if (existing.role !== 'Admin') {
      await User.updateOne({ _id: existing._id }, { $set: { role: 'Admin' } });
      return `existing user ${email} promoted to Admin`;
    }
    return `already exists (${email})`;
  }

  const admin = new User({ name, email, password, role: 'Admin' });
  await admin.save();
  return `created (${email})`;
};

const ensureWallets = async () => {
  const Wallet = require('../models/Wallet');
  const users = await User.find({}).select('_id').lean();
  let created = 0;

  for (const user of users) {
    const result = await Wallet.updateOne(
      { user: user._id },
      { $setOnInsert: { user: user._id, balancePoints: 0 } },
      { upsert: true, setDefaultsOnInsert: true }
    );
    if (result.upsertedCount) created += 1;
  }

  return { users: users.length, created };
};

const run = async () => {
  try {
    await connectDB();

    const seedResult = await ensureSeedData();
    console.log(`Platform settings ready (key: ${seedResult.settings.key})`);
    console.log(`Plans ready: ${seedResult.plans.length} total, ${seedResult.createdPlans} created`);

    const adminSummary = await ensureAdmin();
    console.log(`Admin: ${adminSummary}`);

    let walletSummary = 'skipped';
    try {
      const wallets = await ensureWallets();
      walletSummary = `${wallets.created} created for ${wallets.users} users`;
    } catch (error) {
      walletSummary = `skipped (${error.message})`;
    }
    console.log(`Wallets: ${walletSummary}`);

    console.log('Seed complete.');
  } catch (error) {
    console.error(`Seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

run();

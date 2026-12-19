const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.production') });
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Skill = require('../models/Skill');
const Wallet = require('../models/Wallet');
const { getOrCreateWallet } = require('../utils/wallet');

const GURU_EMAIL = (process.env.MAGNET_EMAIL || 'magnet@skillsathi.app').toLowerCase();
const GURU_PASSWORD = process.env.MAGNET_PASSWORD || 'Magnet@12345';
const GURU_NAME = process.env.MAGNET_NAME || 'Magnet';
const CENTER = { lng: 80.9462, lat: 26.8467, address: 'Hazratganj, Lucknow, Uttar Pradesh' };

const SAMPLE_SKILLS = [
  {
    title: 'React & Modern Web Development',
    description: 'Build real apps with React, Vite and Tailwind. We cover components, hooks, routing, APIs and deployment with small hands-on projects.',
    tags: ['React', 'JavaScript', 'Web Development', 'Frontend'],
    hourlyRate: 450,
    mode: 'Online',
    language: 'English',
    sessionTypes: ['online'],
    featured: true,
  },
  {
    title: 'Spoken English & Interview Practice',
    description: 'Daily conversation practice, grammar fixes and mock interviews for students and job seekers. Notes and speaking drills are included.',
    tags: ['English', 'Communication', 'Interview', 'Spoken English'],
    hourlyRate: 300,
    mode: 'Online',
    language: 'English',
    sessionTypes: ['online'],
    featured: true,
  },
  {
    title: 'Tabla Basics for Beginners',
    description: 'Learn hand posture, basic bols and simple teentaal patterns on your own tabla. Ideal for first-time learners of any age.',
    tags: ['Tabla', 'Music', 'Classical', 'Percussion'],
    hourlyRate: 350,
    mode: 'Offline',
    language: 'Hindi',
    sessionTypes: ['in_person'],
    featured: false,
  },
  {
    title: 'Tally & GST for Small Shops',
    description: 'Practical accounting for shop owners and beginners. Learn invoices, stock entry, GST returns and daily bookkeeping in Tally.',
    tags: ['Tally', 'GST', 'Accounting', 'Business'],
    hourlyRate: 400,
    mode: 'Offline',
    language: 'Hindi',
    sessionTypes: ['in_person'],
    featured: false,
  },
  {
    title: 'Hindi Calligraphy & Hand Lettering',
    description: 'Nib work, Devanagari strokes and greeting card layouts. Materials list is shared before the first class.',
    tags: ['Calligraphy', 'Art', 'Lettering', 'Hindi'],
    hourlyRate: 250,
    mode: 'Offline',
    language: 'Hindi',
    sessionTypes: ['in_person'],
    featured: false,
  },
  {
    title: 'Yoga & Pranayama for Daily Energy',
    description: 'Gentle morning flow, breathing techniques and simple mobility drills for desk workers and students.',
    tags: ['Yoga', 'Pranayama', 'Fitness', 'Wellness'],
    hourlyRate: 200,
    mode: 'Online',
    language: 'Hindi',
    sessionTypes: ['online'],
    featured: false,
  },
  {
    title: 'Digital Marketing for Local Businesses',
    description: 'Set up a Google Business profile, run small WhatsApp and Instagram campaigns, and measure what brings customers.',
    tags: ['Digital Marketing', 'Instagram', 'SEO', 'Small Business'],
    hourlyRate: 500,
    mode: 'Online',
    language: 'English',
    sessionTypes: ['online'],
    featured: true,
  },
  {
    title: 'Maths Tuition for Classes 9–12',
    description: 'Board exam preparation for Algebra, Trigonometry and Calculus. Weekly practice sheets with doubt clearing.',
    tags: ['Mathematics', 'Tuition', 'Board Exams', 'School'],
    hourlyRate: 320,
    mode: 'Offline',
    language: 'English',
    sessionTypes: ['in_person'],
    featured: false,
  },
];

const run = async () => {
  try {
    await connectDB();

    let guru = await User.findOne({ email: GURU_EMAIL });
    if (!guru) {
      guru = await User.create({
        name: GURU_NAME,
        email: GURU_EMAIL,
        password: GURU_PASSWORD,
        role: 'Guru',
        bio: 'Local teacher and maker. I teach practical skills with patience and real projects.',
        location: { type: 'Point', coordinates: [CENTER.lng, CENTER.lat], address: CENTER.address },
      });
      console.log(`Created Guru ${guru.name} (${guru.email})`);
    } else {
      console.log(`Using existing user ${guru.email} (role: ${guru.role})`);
    }

    const walletResult = await getOrCreateWallet(guru._id);
    console.log(`Wallet ready: ${walletResult.balancePoints} points`);

    let created = 0;
    let updated = 0;
    for (const sample of SAMPLE_SKILLS) {
      const existing = await Skill.findOne({ guru: guru._id, title: sample.title });
      const data = {
        guru: guru._id,
        title: sample.title,
        description: sample.description,
        tags: sample.tags,
        hourlyRate: sample.hourlyRate,
        mode: sample.mode,
        language: sample.language,
        sessionTypes: sample.sessionTypes,
        featured: sample.featured,
        status: 'active',
        location: {
          type: 'Point',
          coordinates: [CENTER.lng, CENTER.lat],
          address: CENTER.address,
        },
      };
      if (existing) {
        await Skill.updateOne({ _id: existing._id }, { $set: data });
        updated += 1;
      } else {
        await Skill.create(data);
        created += 1;
      }
    }

    const total = await Skill.countDocuments({ guru: guru._id });
    const wallets = await Wallet.countDocuments({});
    console.log(`Skills: ${created} created, ${updated} updated, ${total} total for Magnet. Wallets: ${wallets}.`);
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

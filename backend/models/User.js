const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: {
    type: String,
    enum: ['Guru', 'Shishya', 'Admin', 'TopupManager', 'SuperAdmin'],
    default: 'Shishya',
  },
  phone: { type: String, trim: true },
  location: {
    type: {
      type: String,
      enum: ['Point'],
    },
    coordinates: {
      type: [Number],
    },
    address: String,
  },
  uid: { type: String, unique: true, sparse: true, index: true },
  avatar: { type: String, default: 'default_avatar_url' },
  bio: { type: String },
  status: {
    type: String,
    enum: ['active', 'suspended'],
    default: 'active',
  },
  permissions: { type: [String], default: [] },
  tier: {
    type: String,
    enum: ['freemium', 'basic'],
    default: 'freemium',
  },
  kyc_status: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending',
  },
  kyc_document: {
    type: String,
    default: null,
  }, // Nepal citizenship or passport document proof
  kyc_verified_at: { type: Date },
  online: { type: Boolean, default: false },
  lastSeenAt: { type: Date },
}, { timestamps: true });

UserSchema.index({ location: '2dsphere' });

UserSchema.pre('save', async function (next) {
  if (!this.uid) {
    this.uid = 'SS' + Math.random().toString(36).slice(2, 10).toUpperCase();
  }
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    return next();
  } catch (error) {
    return next(error);
  }
});

UserSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

UserSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model('User', UserSchema);

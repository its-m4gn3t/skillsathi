const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { buildUserPayload } = require('../utils/userPayload');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
};

const setTokenCookie = (res, token) => {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 24 * 60 * 60 * 1000,
  });
};

exports.registerUser = async (req, res, next) => {
  const { name, email, password, role, coordinates } = req.body;

  try {
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    if (role === 'Admin') {
      return res.status(403).json({ message: 'Admin accounts cannot be self-registered' });
    }

    if (role && !['Guru', 'Shishya'].includes(role)) {
      return res.status(400).json({ message: 'Role must be Guru or Shishya' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: role || 'Shishya',
      location: Array.isArray(coordinates) && coordinates.length === 2
        ? { type: 'Point', coordinates }
        : undefined,
    });

    const token = generateToken(user._id);
    setTokenCookie(res, token);
    const payload = await buildUserPayload(user);

    return res.status(201).json({ token, user: payload });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(400).json({ message: 'User already exists' });
    }
    return next(error);
  }
};

exports.loginUser = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ message: 'Account suspended' });
    }

    user.lastSeenAt = new Date();
    await user.save();

    const token = generateToken(user._id);
    setTokenCookie(res, token);
    const payload = await buildUserPayload(user);

    return res.json({ token, user: payload });
  } catch (error) {
    return next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const payload = await buildUserPayload(req.user);
    return res.status(200).json({ user: payload });
  } catch (error) {
    return next(error);
  }
};

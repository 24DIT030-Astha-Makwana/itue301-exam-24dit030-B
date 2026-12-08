const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const createHttpError = require('../utils/createHttpError');

function getSafeUser(user) {
  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

function signAuthToken(user) {
  if (!process.env.JWT_SECRET) {
    throw createHttpError(500, 'JWT_SECRET is not configured.');
  }

  return jwt.sign(
    { id: String(user._id), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );
}

async function register(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const phone = typeof body.phone === 'string' || typeof body.phone === 'number'
    ? String(body.phone).trim()
    : '';

  if (!name || !email || !password || !phone) {
    throw createHttpError(400, 'name, email, password and phone are required.');
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    throw createHttpError(400, 'email must be a valid email address.');
  }
  if (password.length < 8) {
    throw createHttpError(400, 'password must be at least 8 characters long.');
  }

  if (await User.exists({ email })) {
    throw createHttpError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    password: passwordHash,
    phone,
    role: 'patient',
  });

  const token = signAuthToken(user);

  return res.status(201).json({
    success: true,
    message: 'Patient registered successfully.',
    data: { token, user: getSafeUser(user) },
  });
}

async function login(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    throw createHttpError(400, 'email and password are required.');
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw createHttpError(401, 'Invalid email or password.');
  }

  const token = signAuthToken(user);

  return res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: { token, user: getSafeUser(user) },
  });
}

async function getMe(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw createHttpError(401, 'User account no longer exists.');
  }

  return res.status(200).json({
    success: true,
    message: 'Profile fetched successfully.',
    data: { user: getSafeUser(user) },
  });
}

module.exports = { getMe, login, register };

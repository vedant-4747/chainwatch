const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const { getEnv } = require('../config/env');
const User = require('../models/User');
const {
  authCookieName,
} = require('../middleware/authenticate');
const {
  createCsrfToken,
  csrfCookieName,
} = require('../middleware/csrf');
const AppError = require('../utils/AppError');

const passwordPolicy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,128}$/;

const registerValidation = [
  body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password')
    .matches(passwordPolicy)
    .withMessage('Password must be 10-128 characters with upper, lower, and numeric characters'),
];

const loginValidation = [
  body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password').isString().isLength({ min: 1, max: 128 }),
];

function cookieOptions() {
  const { nodeEnv } = getEnv();
  return {
    secure: nodeEnv === 'production',
    sameSite: 'strict',
    path: '/',
  };
}

function createAuthCookie(res, userId) {
  const config = getEnv();
  const expiresIn = config.jwtExpiresIn;
  const token = jwt.sign({ userId: String(userId) }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn,
  });
  res.cookie(authCookieName, token, {
    ...cookieOptions(),
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000,
  });
}

function issueCsrfToken(req, res) {
  const { jwtSecret } = getEnv();
  const token = createCsrfToken(jwtSecret);
  res.cookie(csrfCookieName, token, {
    ...cookieOptions(),
    httpOnly: false,
  });
  return res.status(200).json({ success: true, data: { csrfToken: token } });
}

async function register(req, res) {
  const email = req.body.email.toLowerCase();
  const existingUser = await User.exists({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_IN_USE');
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const user = await User.create({
    email,
    passwordHash,
    thresholdEth: getEnv().flagThresholdEth,
  });

  createAuthCookie(res, user._id);
  return res.status(201).json({
    success: true,
    data: { user: { id: String(user._id), email: user.email, thresholdEth: user.thresholdEth } },
  });
}

async function login(req, res) {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
    throw new AppError('Email or password is incorrect', 401, 'INVALID_CREDENTIALS');
  }

  createAuthCookie(res, user._id);
  return res.status(200).json({
    success: true,
    data: { user: { id: String(user._id), email: user.email, thresholdEth: user.thresholdEth } },
  });
}

function logout(req, res) {
  res.clearCookie(authCookieName, { ...cookieOptions(), httpOnly: true });
  res.clearCookie(csrfCookieName, { ...cookieOptions(), httpOnly: false });
  return res.status(200).json({ success: true, data: { message: 'Logged out' } });
}

async function currentUser(req, res) {
  const user = await User.findById(req.userId).select('email thresholdEth createdAt');
  if (!user) {
    throw new AppError('User account was not found', 401, 'UNAUTHENTICATED');
  }

  return res.status(200).json({
    success: true,
    data: {
      user: {
        id: String(user._id),
        email: user.email,
        thresholdEth: user.thresholdEth,
        createdAt: user.createdAt,
      },
    },
  });
}

module.exports = {
  currentUser,
  issueCsrfToken,
  login,
  loginValidation,
  logout,
  passwordPolicy,
  register,
  registerValidation,
};

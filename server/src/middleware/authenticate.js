const jwt = require('jsonwebtoken');
const { getEnv } = require('../config/env');
const AppError = require('../utils/AppError');

const authCookieName = 'chainwatch_token';

function authenticate(req, res, next) {
  const token = req.cookies[authCookieName];
  if (!token) {
    return next(new AppError('Authentication is required', 401, 'UNAUTHENTICATED'));
  }

  try {
    const { userId } = jwt.verify(token, getEnv().jwtSecret, {
      algorithms: ['HS256'],
    });
    if (!userId) {
      throw new Error('Token subject is missing');
    }
    req.userId = userId;
    return next();
  } catch (error) {
    return next(new AppError('Authentication is required', 401, 'UNAUTHENTICATED'));
  }
}

module.exports = { authenticate, authCookieName };

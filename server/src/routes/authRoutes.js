const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authenticate');
const validateRequest = require('../middleware/validation');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts' },
  },
});

router.get('/csrf', asyncHandler(authController.issueCsrfToken));
router.post(
  '/register',
  authLimiter,
  authController.registerValidation,
  validateRequest,
  asyncHandler(authController.register),
);
router.post(
  '/login',
  authLimiter,
  authController.loginValidation,
  validateRequest,
  asyncHandler(authController.login),
);
router.post('/logout', asyncHandler(authController.logout));
router.get('/me', authenticate, asyncHandler(authController.currentUser));

module.exports = router;

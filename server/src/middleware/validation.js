const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(
      new AppError('Request validation failed', 400, 'VALIDATION_ERROR', {
        fields: errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
      }),
    );
  }

  return next();
}

module.exports = validateRequest;

const AppError = require('../utils/AppError');

function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.path}`, 404, 'NOT_FOUND'));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  let code = error.code || 'INTERNAL_ERROR';
  let details = error.details;

  if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
  } else if (error.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
  }

  const message = statusCode >= 500 ? 'An unexpected error occurred' : error.message;

  if (statusCode >= 500 && !error.isOperational) {
    console.error(error);
  }

  const body = {
    success: false,
    error: { code, message },
  };
  if (details) body.error.details = details;

  return res.status(statusCode).json(body);
}

module.exports = { errorHandler, notFoundHandler };

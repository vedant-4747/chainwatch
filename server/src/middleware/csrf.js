const crypto = require('crypto');
const AppError = require('../utils/AppError');

const csrfCookieName = 'chainwatch_csrf';

function createCsrfToken(secret) {
  const nonce = crypto.randomBytes(32).toString('hex');
  const signature = crypto.createHmac('sha256', secret).update(nonce).digest('hex');
  return `${nonce}.${signature}`;
}

function verifyCsrfToken(token, secret) {
  if (typeof token !== 'string') return false;

  const [nonce, signature, ...rest] = token.split('.');
  if (!nonce || !signature || rest.length || !/^[a-f0-9]{64}$/.test(signature)) {
    return false;
  }

  const expected = crypto.createHmac('sha256', secret).update(nonce).digest();
  const actual = Buffer.from(signature, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function csrfProtection({ clientUrl, secret, secure }) {
  return function protectCsrf(req, res, next) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return next();
    }

    const origin = req.get('origin');
    if (origin && origin !== clientUrl) {
      return next(new AppError('Request origin is not allowed', 403, 'CSRF_INVALID'));
    }

    const cookieToken = req.cookies[csrfCookieName];
    const headerToken = req.get('x-csrf-token');
    if (
      !cookieToken ||
      cookieToken !== headerToken ||
      !verifyCsrfToken(cookieToken, secret)
    ) {
      return next(new AppError('CSRF token is missing or invalid', 403, 'CSRF_INVALID'));
    }

    return next();
  };
}

module.exports = {
  createCsrfToken,
  csrfCookieName,
  csrfProtection,
  verifyCsrfToken,
};

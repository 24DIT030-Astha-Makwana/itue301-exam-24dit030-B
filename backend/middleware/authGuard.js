const jwt = require('jsonwebtoken');
const createHttpError = require('../utils/createHttpError');

function sendUnauthorized(res, message) {
  return res.status(401).json({ success: false, message });
}

function authGuard(req, res, next) {
  const authorization = req.get('Authorization') || '';
  const tokenMatch = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!tokenMatch) {
    return sendUnauthorized(res, 'A Bearer token is required.');
  }

  if (!process.env.JWT_SECRET) {
    return next(createHttpError(500, 'JWT_SECRET is not configured.'));
  }

  let decoded;
  try {
    decoded = jwt.verify(tokenMatch[1], process.env.JWT_SECRET);
  } catch (_error) {
    return sendUnauthorized(res, 'The authentication token is invalid or expired.');
  }

  if (
    !decoded
    || typeof decoded !== 'object'
    || typeof decoded.id !== 'string'
    || !decoded.id
    || !['patient', 'doctor'].includes(decoded.role)
  ) {
    return sendUnauthorized(res, 'The authentication token is invalid or expired.');
  }

  req.user = { id: decoded.id, role: decoded.role };
  return next();
}

module.exports = authGuard;

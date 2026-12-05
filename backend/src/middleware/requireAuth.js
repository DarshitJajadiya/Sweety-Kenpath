const httpError = require('../utils/httpError');
const { verifyToken } = require('../utils/token');

// Protects a route: expects "Authorization: Bearer <token>" and sets
// req.userId so handlers only ever work with the logged-in user's data.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(httpError(401, 'Please log in to continue.'));
  }

  try {
    req.userId = verifyToken(token);
    next();
  } catch {
    next(httpError(401, 'Your session is invalid or has expired. Please log in again.'));
  }
}

module.exports = requireAuth;

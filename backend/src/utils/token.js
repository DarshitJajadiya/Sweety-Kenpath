const jwt = require('jsonwebtoken');

function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

// Returns the user id from a valid token; throws if invalid or expired.
function verifyToken(token) {
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  return Number(payload.sub);
}

module.exports = { signToken, verifyToken };

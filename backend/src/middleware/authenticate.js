const { extractBearerToken, verifyAuthToken } = require('../utils/jwt');

/**
 * Verifies the Authorization: Bearer <token> header and attaches req.user.
 */
function authenticate(req, _res, next) {
  try {
    const token = extractBearerToken(req.headers.authorization);
    req.user = verifyAuthToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { authenticate };

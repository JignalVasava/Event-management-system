const jwt = require('jsonwebtoken');
const { loadEnv } = require('../config/env');
const { UnauthorizedError } = require('./AppError');

function extractBearerToken(authorizationHeader) {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Authentication token is required');
  }

  const token = authorizationHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw new UnauthorizedError('Authentication token is required');
  }

  return token;
}

function signAuthToken(user) {
  const { jwtSecret, jwtExpiresIn } = loadEnv();
  return jwt.sign(
    {
      name: user.name,
      email: user.email,
      role: user.role,
    },
    jwtSecret,
    {
      subject: String(user.id),
      expiresIn: jwtExpiresIn,
    }
  );
}

function verifyAuthToken(token) {
  try {
    const { jwtSecret } = loadEnv();
    const decoded = jwt.verify(token, jwtSecret);
    const userId = Number.parseInt(decoded.sub, 10);

    if (!Number.isInteger(userId) || userId <= 0 || !decoded.email || !decoded.role) {
      throw new UnauthorizedError('Invalid authentication token payload');
    }

    return {
      id: userId,
      name: decoded.name ?? '',
      email: decoded.email,
      role: decoded.role,
    };
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      throw err;
    }
    if (err instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Authentication token has expired', 'TOKEN_EXPIRED');
    }
    throw new UnauthorizedError('Invalid authentication token', 'INVALID_TOKEN');
  }
}

module.exports = {
  extractBearerToken,
  signAuthToken,
  verifyAuthToken,
};

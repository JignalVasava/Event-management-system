import jwt, { SignOptions } from 'jsonwebtoken';
import { loadEnv } from '../config/env';
import { AuthenticatedUser, UserRole } from '../types/domain';
import { UnauthorizedError } from './AppError';

interface JwtClaims extends jwt.JwtPayload {
  sub: string;
  name: string;
  email: string;
  role: UserRole;
}

export function extractBearerToken(authorizationHeader: string | undefined): string {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Authentication token is required');
  }

  const token = authorizationHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw new UnauthorizedError('Authentication token is required');
  }

  return token;
}

export function signAuthToken(user: AuthenticatedUser): string {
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
      expiresIn: jwtExpiresIn as SignOptions['expiresIn'],
    }
  );
}

export function verifyAuthToken(token: string): AuthenticatedUser {
  try {
    const { jwtSecret } = loadEnv();
    const decoded = jwt.verify(token, jwtSecret) as JwtClaims;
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

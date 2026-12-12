import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { loadEnv } from '../config/env';
import { AuthenticatedUser, UserRole } from '../types/domain';
import { UnauthorizedError } from '../utils/AppError';

interface JwtClaims extends jwt.JwtPayload {
  sub: string;
  name: string;
  email: string;
  role: UserRole;
}

/**
 * Verifies the Authorization: Bearer <token> header and attaches req.user.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new UnauthorizedError('Authentication token is required'));
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next(new UnauthorizedError('Authentication token is required'));
    return;
  }

  try {
    const { jwtSecret } = loadEnv();
    const decoded = jwt.verify(token, jwtSecret) as JwtClaims;
    const userId = Number.parseInt(decoded.sub, 10);

    if (!Number.isInteger(userId) || userId <= 0 || !decoded.email || !decoded.role) {
      next(new UnauthorizedError('Invalid authentication token payload'));
      return;
    }

    const user: AuthenticatedUser = {
      id: userId,
      name: decoded.name ?? '',
      email: decoded.email,
      role: decoded.role,
    };

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      next(new UnauthorizedError('Authentication token has expired', 'TOKEN_EXPIRED'));
      return;
    }
    next(new UnauthorizedError('Invalid authentication token', 'INVALID_TOKEN'));
  }
}

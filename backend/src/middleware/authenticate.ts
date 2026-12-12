import { NextFunction, Request, Response } from 'express';
import { extractBearerToken, verifyAuthToken } from '../utils/jwt';

/**
 * Verifies the Authorization: Bearer <token> header and attaches req.user.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  try {
    const token = extractBearerToken(req.headers.authorization);
    req.user = verifyAuthToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

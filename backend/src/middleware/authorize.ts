import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../types/domain';
import { ForbiddenError, UnauthorizedError } from '../utils/AppError';

/**
 * Enforces that req.user holds one of the allowed roles.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('You do not have permission to perform this action'));
      return;
    }

    next();
  };
}

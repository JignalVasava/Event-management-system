import { NextFunction, Request, Response } from 'express';
import { requireRole } from '../../src/middleware/authorize';
import { ForbiddenError, UnauthorizedError } from '../../src/utils/AppError';

describe('requireRole authorization middleware', () => {
  const mockResponse = {} as Response;

  it('calls next with UnauthorizedError when req.user is absent', () => {
    const req = {} as Request;
    const next = jest.fn() as NextFunction;

    requireRole('ADMIN')(req, mockResponse, next);

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('calls next with ForbiddenError when user lacks required role', () => {
    const req = {
      user: { id: 1, name: 'Student', email: 'student@campus.edu', role: 'USER' },
    } as unknown as Request;
    const next = jest.fn() as NextFunction;

    requireRole('ADMIN')(req, mockResponse, next);

    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });

  it('calls next without error when user has required ADMIN role', () => {
    const req = {
      user: { id: 2, name: 'Admin', email: 'admin@campus.edu', role: 'ADMIN' },
    } as unknown as Request;
    const next = jest.fn() as NextFunction;

    requireRole('ADMIN')(req, mockResponse, next);

    expect(next).toHaveBeenCalledWith();
  });
});

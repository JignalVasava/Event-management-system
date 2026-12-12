const { requireRole } = require('../../src/middleware/authorize');
const { ForbiddenError, UnauthorizedError } = require('../../src/utils/AppError');

describe('requireRole authorization middleware', () => {
  const mockResponse = {};

  it('calls next with UnauthorizedError when req.user is absent', () => {
    const req = {};
    const next = jest.fn();

    requireRole('ADMIN')(req, mockResponse, next);

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('calls next with ForbiddenError when user lacks required role', () => {
    const req = {
      user: { id: 1, name: 'Student', email: 'student@campus.edu', role: 'USER' },
    };
    const next = jest.fn();

    requireRole('ADMIN')(req, mockResponse, next);

    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });

  it('calls next without error when user has required ADMIN role', () => {
    const req = {
      user: { id: 2, name: 'Admin', email: 'admin@campus.edu', role: 'ADMIN' },
    };
    const next = jest.fn();

    requireRole('ADMIN')(req, mockResponse, next);

    expect(next).toHaveBeenCalledWith();
  });
});

const { ForbiddenError, UnauthorizedError } = require('../utils/AppError');

/**
 * Enforces that req.user holds one of the allowed roles.
 */
function requireRole(...allowedRoles) {
  return (req, _res, next) => {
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

module.exports = { requireRole };

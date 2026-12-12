const { Router } = require('express');
const { authenticate } = require('../../middleware/authenticate');
const { authRateLimiter } = require('../../middleware/rateLimiter');
const { validate } = require('../../middleware/validate');
const { loginSchema, registerSchema } = require('./auth.schemas');

function createAuthRouter(controller) {
  const router = Router();

  router.post('/register', authRateLimiter, validate(registerSchema), controller.register);
  router.post('/login', authRateLimiter, validate(loginSchema), controller.login);
  router.get('/me', authenticate, controller.me);

  return router;
}

module.exports = { createAuthRouter };

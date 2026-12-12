const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const { errorHandler } = require('./middleware/errorHandler');
const { AuthController } = require('./modules/auth/auth.controller');
const { AuthRepository } = require('./modules/auth/auth.repository');
const { createAuthRouter } = require('./modules/auth/auth.routes');
const { AuthService } = require('./modules/auth/auth.service');
const { NotFoundError } = require('./utils/AppError');
const { systemClock } = require('./utils/clock');

function createApp({
  db,
  clock = systemClock,
  corsOrigin = 'http://localhost:5173',
}) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigin,
      credentials: false,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'spark-api' });
  });

  const authRepository = new AuthRepository(db);
  const authService = new AuthService(authRepository, clock);
  const authController = new AuthController(authService);
  app.use('/api/auth', createAuthRouter(authController));

  app.use((_req, _res, next) => {
    next(new NotFoundError('API endpoint not found'));
  });

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

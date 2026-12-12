import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import Database from 'better-sqlite3';
import { errorHandler } from './middleware/errorHandler';
import { AuthController } from './modules/auth/auth.controller';
import { AuthRepository } from './modules/auth/auth.repository';
import { createAuthRouter } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';
import { NotFoundError } from './utils/AppError';
import { Clock, systemClock } from './utils/clock';

export interface AppDependencies {
  db: Database.Database;
  clock?: Clock;
  corsOrigin?: string;
}

export function createApp({
  db,
  clock = systemClock,
  corsOrigin = 'http://localhost:5173',
}: AppDependencies): Express {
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

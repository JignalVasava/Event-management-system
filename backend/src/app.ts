import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import Database from 'better-sqlite3';
import { errorHandler } from './middleware/errorHandler';
import { Clock, systemClock } from './utils/clock';
import { NotFoundError } from './utils/AppError';

export interface AppDependencies {
  db: Database.Database;
  clock?: Clock;
  corsOrigin?: string;
}

export function createApp({
  db: _db,
  clock: _clock = systemClock,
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

  app.use((_req, _res, next) => {
    next(new NotFoundError('API endpoint not found'));
  });

  app.use(errorHandler);

  return app;
}

const cors = require('cors');
const express = require('express');
const fs = require('fs');
const helmet = require('helmet');
const os = require('os');
const path = require('path');
const { errorHandler } = require('./middleware/errorHandler');
const { AuthController } = require('./modules/auth/auth.controller');
const { AuthRepository } = require('./modules/auth/auth.repository');
const { createAuthRouter } = require('./modules/auth/auth.routes');
const { AuthService } = require('./modules/auth/auth.service');
const { BookingsController } = require('./modules/bookings/bookings.controller');
const { BookingsRepository } = require('./modules/bookings/bookings.repository');
const { createBookingsRouter } = require('./modules/bookings/bookings.routes');
const { BookingsService } = require('./modules/bookings/bookings.service');
const { EventsController } = require('./modules/events/events.controller');
const { EventsRepository } = require('./modules/events/events.repository');
const { createAdminEventsRouter, createEventsRouter } = require('./modules/events/events.routes');
const { EventsService } = require('./modules/events/events.service');
const { NotFoundError } = require('./utils/AppError');
const { systemClock } = require('./utils/clock');

function createApp({
  db,
  clock = systemClock,
  corsOrigin = 'http://localhost:5173',
  uploadsDir,
}) {
  const app = express();

  const resolvedUploadsDir =
    uploadsDir ||
    (process.env.NODE_ENV === 'test'
      ? path.join(os.tmpdir(), 'spark-test-uploads')
      : path.resolve(process.cwd(), 'uploads'));
  fs.mkdirSync(resolvedUploadsDir, { recursive: true });

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: corsOrigin,
      credentials: false,
    })
  );
  app.use(express.json({ limit: '5mb' }));
  app.use('/uploads', express.static(resolvedUploadsDir));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'spark-api' });
  });

  const authRepository = new AuthRepository(db);
  const authService = new AuthService(authRepository, clock);
  const authController = new AuthController(authService);
  app.use('/api/auth', createAuthRouter(authController));

  const bookingsRepository = new BookingsRepository(db);
  const bookingsService = new BookingsService(bookingsRepository, clock);
  const bookingsController = new BookingsController(bookingsService);

  const eventsRepository = new EventsRepository(db);
  const eventsService = new EventsService(eventsRepository, clock);
  const eventsController = new EventsController(eventsService, resolvedUploadsDir);
  app.use('/api/events', createEventsRouter(eventsController, bookingsController));
  app.use('/api/admin/events', createAdminEventsRouter(eventsController));
  app.use('/api/bookings', createBookingsRouter(bookingsController));

  app.use((_req, _res, next) => {
    next(new NotFoundError('API endpoint not found'));
  });

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

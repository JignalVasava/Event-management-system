const { Router } = require('express');
const { authenticate } = require('../../middleware/authenticate');
const { requireRole } = require('../../middleware/authorize');
const { validate } = require('../../middleware/validate');
const { addSeatsSchema, bookTicketsSchema } = require('../bookings/bookings.schemas');
const {
  createEventSchema,
  eventIdParamSchema,
  searchEventsSchema,
  updateEventSchema,
  uploadImageSchema,
} = require('./events.schemas');

function createEventsRouter(eventsController, bookingsController) {
  const router = Router();

  router.use(authenticate);

  router.get('/', eventsController.listUpcoming);
  router.get('/search', validate(searchEventsSchema, 'query'), eventsController.search);
  router.get('/:id', validate(eventIdParamSchema, 'params'), eventsController.getById);

  router.post(
    '/upload-image',
    requireRole('ADMIN'),
    validate(uploadImageSchema),
    eventsController.uploadImage
  );
  router.post('/', requireRole('ADMIN'), validate(createEventSchema), eventsController.create);
  router.put(
    '/:id',
    requireRole('ADMIN'),
    validate(eventIdParamSchema, 'params'),
    validate(updateEventSchema),
    eventsController.update
  );
  router.delete(
    '/:id',
    requireRole('ADMIN'),
    validate(eventIdParamSchema, 'params'),
    eventsController.remove
  );

  if (bookingsController) {
    router.post(
      '/:id/book',
      validate(eventIdParamSchema, 'params'),
      validate(bookTicketsSchema),
      bookingsController.book
    );
    router.post(
      '/:id/add-seats',
      requireRole('ADMIN'),
      validate(eventIdParamSchema, 'params'),
      validate(addSeatsSchema),
      bookingsController.addSeats
    );
  }

  return router;
}

function createAdminEventsRouter(controller) {
  const router = Router();
  router.use(authenticate, requireRole('ADMIN'));
  router.get('/', controller.listAdmin);
  return router;
}

module.exports = { createEventsRouter, createAdminEventsRouter };

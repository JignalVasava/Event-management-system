const { Router } = require('express');
const { authenticate } = require('../../middleware/authenticate');
const { requireRole } = require('../../middleware/authorize');
const { validate } = require('../../middleware/validate');
const {
  createEventSchema,
  eventIdParamSchema,
  searchEventsSchema,
  updateEventSchema,
} = require('./events.schemas');

function createEventsRouter(controller) {
  const router = Router();

  router.use(authenticate);

  router.get('/', controller.listUpcoming);
  router.get('/search', validate(searchEventsSchema, 'query'), controller.search);
  router.get('/:id', validate(eventIdParamSchema, 'params'), controller.getById);

  router.post('/', requireRole('ADMIN'), validate(createEventSchema), controller.create);
  router.put(
    '/:id',
    requireRole('ADMIN'),
    validate(eventIdParamSchema, 'params'),
    validate(updateEventSchema),
    controller.update
  );
  router.delete(
    '/:id',
    requireRole('ADMIN'),
    validate(eventIdParamSchema, 'params'),
    controller.remove
  );

  return router;
}

function createAdminEventsRouter(controller) {
  const router = Router();
  router.use(authenticate, requireRole('ADMIN'));
  router.get('/', controller.listAdmin);
  return router;
}

module.exports = { createEventsRouter, createAdminEventsRouter };

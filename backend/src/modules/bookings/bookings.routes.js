const { Router } = require('express');
const { authenticate } = require('../../middleware/authenticate');
const { validate } = require('../../middleware/validate');
const { bookingIdParamSchema } = require('./bookings.schemas');

function createBookingsRouter(controller) {
  const router = Router();

  router.use(authenticate);

  router.get('/me', controller.getMyBookings);
  router.post('/:id/cancel', validate(bookingIdParamSchema, 'params'), controller.cancel);

  return router;
}

module.exports = { createBookingsRouter };

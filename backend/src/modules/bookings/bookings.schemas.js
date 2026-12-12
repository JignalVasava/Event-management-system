const { z } = require('zod');

const bookTicketsSchema = z.object({
  tickets: z
    .number({
      required_error: 'Ticket quantity is required',
      invalid_type_error: 'Ticket quantity must be a whole number',
    })
    .int('Ticket quantity must be a whole number')
    .min(1, 'Ticket quantity must be at least 1'),
});

const addSeatsSchema = z.object({
  seats: z
    .number({
      required_error: 'Seat count is required',
      invalid_type_error: 'Seat count must be a whole number',
    })
    .int('Seat count must be a whole number')
    .min(1, 'Seat count must be at least 1'),
});

const bookingIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Booking ID must be a positive integer'),
});

module.exports = {
  bookTicketsSchema,
  addSeatsSchema,
  bookingIdParamSchema,
};

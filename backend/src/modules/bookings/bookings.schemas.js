const { z } = require('zod');

function positiveWholeInt(label) {
  return z
    .number({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be a whole number`,
    })
    .int(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1`);
}

const bookTicketsSchema = z.object({
  tickets: positiveWholeInt('Ticket quantity'),
});

const addSeatsSchema = z.object({
  seats: positiveWholeInt('Seat count'),
});

const bookingIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Booking ID must be a positive integer'),
});

module.exports = {
  bookTicketsSchema,
  addSeatsSchema,
  bookingIdParamSchema,
};

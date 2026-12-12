const { z } = require('zod');

const isoDateTimeString = z
  .string({ required_error: 'Event date and time is required' })
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: 'Event date and time must be a valid ISO-8601 date string',
  })
  .transform((value) => new Date(value).toISOString());

const optionalImageUrl = z
  .string()
  .trim()
  .max(1000, 'Image URL is too long')
  .refine(
    (value) =>
      value === '' ||
      value.startsWith('http://') ||
      value.startsWith('https://') ||
      value.startsWith('/'),
    { message: 'Image URL must be an http(s) URL or relative path' }
  )
  .optional()
  .default('');

const createEventSchema = z.object({
  eventCode: z
    .string({ required_error: 'Event code is required' })
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(50, 'Event code must be at most 50 characters'),
  name: z
    .string({ required_error: 'Event name is required' })
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(150, 'Event name must be at most 150 characters'),
  description: z.string().trim().max(4000, 'Description is too long').optional().default(''),
  venue: z
    .string({ required_error: 'Venue is required' })
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(200, 'Venue must be at most 200 characters'),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(2, 'Category must be at least 2 characters')
    .max(80, 'Category must be at most 80 characters'),
  eventDateTime: isoDateTimeString,
  ticketPrice: z
    .number({ required_error: 'Ticket price is required' })
    .finite('Ticket price must be a finite number')
    .min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z
    .number({ required_error: 'Available seats is required' })
    .int('Available seats must be a whole number')
    .min(0, 'Available seats cannot be negative'),
  imageUrl: optionalImageUrl,
});

const updateEventSchema = z.object({
  eventCode: z
    .string({ required_error: 'Event code is required' })
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(50, 'Event code must be at most 50 characters'),
  name: z
    .string({ required_error: 'Event name is required' })
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(150, 'Event name must be at most 150 characters'),
  description: z.string().trim().max(4000, 'Description is too long').optional().default(''),
  venue: z
    .string({ required_error: 'Venue is required' })
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(200, 'Venue must be at most 200 characters'),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(2, 'Category must be at least 2 characters')
    .max(80, 'Category must be at most 80 characters'),
  eventDateTime: isoDateTimeString,
  ticketPrice: z
    .number({ required_error: 'Ticket price is required' })
    .finite('Ticket price must be a finite number')
    .min(0, 'Ticket price cannot be negative'),
  imageUrl: optionalImageUrl,
});

const optionalDateQuery = z
  .string()
  .trim()
  .optional()
  .refine((val) => val === undefined || val === '' || !Number.isNaN(Date.parse(val)), {
    message: 'Invalid date filter format',
  })
  .transform((val) => (val ? new Date(val).toISOString() : undefined));

const optionalPriceQuery = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === undefined || val === '' ? undefined : Number(val)))
  .refine((val) => val === undefined || (Number.isFinite(val) && val >= 0), {
    message: 'Price filter must be a non-negative number',
  });

const searchEventsSchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.string().trim().optional(),
    startDate: optionalDateQuery,
    endDate: optionalDateQuery,
    minPrice: optionalPriceQuery,
    maxPrice: optionalPriceQuery,
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate && Date.parse(data.startDate) > Date.parse(data.endDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startDate'],
        message: 'startDate cannot be later than endDate',
      });
    }
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'minPrice cannot be greater than maxPrice',
      });
    }
  });

const eventIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Event ID must be a positive integer'),
});

module.exports = {
  createEventSchema,
  updateEventSchema,
  searchEventsSchema,
  eventIdParamSchema,
};

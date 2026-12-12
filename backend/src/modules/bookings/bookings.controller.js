const { UnauthorizedError } = require('../../utils/AppError');

class BookingsController {
  constructor(bookingsService) {
    this.bookingsService = bookingsService;
  }

  book = (req, res, next) => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const result = this.bookingsService.bookTickets({
        userId: req.user.id,
        eventId: req.params.id,
        tickets: req.body.tickets,
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  addSeats = (req, res, next) => {
    try {
      const event = this.bookingsService.addSeats({
        eventId: req.params.id,
        seats: req.body.seats,
      });
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  getMyBookings = (req, res, next) => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const bookings = this.bookingsService.getMyBookings(req.user.id);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = (req, res, next) => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const result = this.bookingsService.cancelBooking({
        userId: req.user.id,
        bookingId: req.params.id,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { BookingsController };

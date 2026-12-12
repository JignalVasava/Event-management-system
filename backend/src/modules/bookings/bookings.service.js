const { ConflictError, NotFoundError } = require('../../utils/AppError');
const { systemClock } = require('../../utils/clock');
const { paiseToRupees } = require('../../utils/money');
const { serializeEvent } = require('../events/events.service');
const { BookingsRepository } = require('./bookings.repository');

function serializeBooking(row) {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    unitPriceAtBooking: paiseToRupees(row.unit_price_at_booking),
    totalPrice: paiseToRupees(row.total_price),
    status: row.status,
    bookedAt: row.booked_at,
    cancelledAt: row.cancelled_at,
  };
}

class BookingsService {
  constructor(dbOrRepo, clock = systemClock) {
    // Accept either a raw Database (for concise unit tests) or BookingsRepository
    this.bookingsRepository =
      dbOrRepo instanceof BookingsRepository ? dbOrRepo : new BookingsRepository(dbOrRepo);
    this.clock = clock;
  }

  bookTickets({ userId, eventId, tickets }) {
    const now = this.clock.now();
    const nowIso = now.toISOString();
    const nowMs = now.getTime();

    return this.bookingsRepository.runImmediateTransaction(() => {
      const event = this.bookingsRepository.findEventById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      if (nowMs >= Date.parse(event.event_datetime)) {
        throw new ConflictError(
          'Booking is closed because the event has already started',
          'EVENT_ALREADY_STARTED'
        );
      }

      const updatedRows = this.bookingsRepository.decrementSeatsIfAvailable(
        eventId,
        tickets,
        nowIso
      );
      if (updatedRows !== 1) {
        throw new ConflictError(
          'Not enough seats available for this event',
          'INSUFFICIENT_SEATS'
        );
      }

      const unitPricePaise = event.ticket_price;
      const totalPricePaise = unitPricePaise * tickets;

      const booking = this.bookingsRepository.insertBooking({
        userId,
        eventId,
        tickets,
        unitPricePaise,
        totalPricePaise,
        bookedAt: nowIso,
      });

      const updatedEvent = this.bookingsRepository.findEventById(eventId);

      return {
        booking: serializeBooking(booking),
        event: {
          id: updatedEvent.id,
          seatsAvailable: updatedEvent.seats_available,
        },
      };
    });
  }

  addSeats({ eventId, seats }) {
    const nowIso = this.clock.now().toISOString();

    return this.bookingsRepository.runImmediateTransaction(() => {
      const updatedRows = this.bookingsRepository.incrementSeats(eventId, seats, nowIso);
      if (updatedRows !== 1) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      const updatedEvent = this.bookingsRepository.findEventById(eventId);
      return serializeEvent(updatedEvent);
    });
  }
}

module.exports = { BookingsService, serializeBooking };

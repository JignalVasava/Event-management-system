const { ConflictError, ForbiddenError, NotFoundError } = require('../../utils/AppError');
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

function serializeBookingWithEvent(row) {
  return {
    ...serializeBooking(row),
    event: {
      id: row.event_id,
      eventCode: row.event_code,
      name: row.event_name,
      description: row.event_description,
      venue: row.event_venue,
      category: row.event_category,
      eventDateTime: row.event_datetime,
      ticketPrice: paiseToRupees(row.event_current_price),
      seatsAvailable: row.event_seats_available,
      imageUrl: row.event_image_url,
      deletedAt: row.event_deleted_at,
    },
  };
}

class BookingsService {
  constructor(dbOrRepo, clock = systemClock) {
    // Accept either a raw Database (for concise unit tests) or BookingsRepository
    this.bookingsRepository =
      dbOrRepo instanceof BookingsRepository ? dbOrRepo : new BookingsRepository(dbOrRepo);
    this.clock = clock;
  }

  assertEventNotStarted(event, nowMs, message) {
    if (nowMs >= Date.parse(event.event_datetime)) {
      throw new ConflictError(message, 'EVENT_ALREADY_STARTED');
    }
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

      this.assertEventNotStarted(
        event,
        nowMs,
        'Booking is closed because the event has already started'
      );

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

  getMyBookings(userId) {
    return this.bookingsRepository
      .findBookingsByUserWithEvents(userId)
      .map(serializeBookingWithEvent);
  }

  cancelBooking({ userId, bookingId }) {
    const now = this.clock.now();
    const nowIso = now.toISOString();
    const nowMs = now.getTime();

    return this.bookingsRepository.runImmediateTransaction(() => {
      const booking = this.bookingsRepository.findBookingById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
      }

      if (booking.user_id !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status !== 'confirmed') {
        throw new ConflictError('This booking has already been cancelled', 'ALREADY_CANCELLED');
      }

      const event = this.bookingsRepository.findEventById(booking.event_id, {
        includeDeleted: true,
      });
      if (!event) {
        throw new NotFoundError('Associated event not found', 'EVENT_NOT_FOUND');
      }

      this.assertEventNotStarted(
        event,
        nowMs,
        'Bookings cannot be cancelled once the event has started'
      );

      const cancelledRows = this.bookingsRepository.markBookingCancelled(
        bookingId,
        userId,
        nowIso
      );
      if (cancelledRows !== 1) {
        throw new ConflictError('This booking has already been cancelled', 'ALREADY_CANCELLED');
      }

      this.bookingsRepository.incrementSeats(booking.event_id, booking.tickets, nowIso, {
        allowDeleted: true,
      });

      const updatedBooking = this.bookingsRepository.findBookingById(bookingId);
      const updatedEvent = this.bookingsRepository.findEventById(booking.event_id, {
        includeDeleted: true,
      });

      return {
        booking: serializeBooking(updatedBooking),
        event: {
          id: updatedEvent.id,
          seatsAvailable: updatedEvent.seats_available,
        },
      };
    });
  }
}

module.exports = { BookingsService, serializeBooking };

class BookingsRepository {
  constructor(db) {
    this.db = db;
  }

  runImmediateTransaction(fn) {
    return this.db.transaction(fn).immediate();
  }

  findEventById(eventId, { includeDeleted = false } = {}) {
    const query = includeDeleted
      ? 'SELECT * FROM events WHERE id = ?'
      : 'SELECT * FROM events WHERE id = ? AND deleted_at IS NULL';
    return this.db.prepare(query).get(eventId);
  }

  decrementSeatsIfAvailable(eventId, tickets, timestamp) {
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available - ?, updated_at = ?
         WHERE id = ? AND deleted_at IS NULL AND seats_available >= ?`
      )
      .run(tickets, timestamp, eventId, tickets);
    return result.changes;
  }

  incrementSeats(eventId, seats, timestamp, { allowDeleted = false } = {}) {
    const deletedFilter = allowDeleted ? '' : ' AND deleted_at IS NULL';
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ?${deletedFilter}`
      )
      .run(seats, timestamp, eventId);
    return result.changes;
  }

  insertBooking({ userId, eventId, tickets, unitPricePaise, totalPricePaise, bookedAt }) {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (
           user_id, event_id, tickets, unit_price_at_booking, total_price, status, booked_at
         ) VALUES (?, ?, ?, ?, ?, 'confirmed', ?)`
      )
      .run(userId, eventId, tickets, unitPricePaise, totalPricePaise, bookedAt);

    return this.findBookingById(Number(result.lastInsertRowid));
  }

  findBookingById(bookingId) {
    return this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  }

  markBookingCancelled(bookingId, userId, cancelledAt) {
    const result = this.db
      .prepare(
        `UPDATE bookings
         SET status = 'cancelled', cancelled_at = ?
         WHERE id = ? AND user_id = ? AND status = 'confirmed'`
      )
      .run(cancelledAt, bookingId, userId);
    return result.changes;
  }

  findBookingsByUserWithEvents(userId) {
    return this.db
      .prepare(
        `SELECT
           b.id,
           b.user_id,
           b.event_id,
           b.tickets,
           b.unit_price_at_booking,
           b.total_price,
           b.status,
           b.booked_at,
           b.cancelled_at,
           e.event_code,
           e.name AS event_name,
           e.description AS event_description,
           e.venue AS event_venue,
           e.category AS event_category,
           e.event_datetime AS event_datetime,
           e.ticket_price AS event_current_price,
           e.seats_available AS event_seats_available,
           e.image_url AS event_image_url,
           e.deleted_at AS event_deleted_at
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`
      )
      .all(userId);
  }
}

module.exports = { BookingsRepository };

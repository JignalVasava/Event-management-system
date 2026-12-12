class BookingsRepository {
  constructor(db) {
    this.db = db;
  }

  runImmediateTransaction(fn) {
    return this.db.transaction(fn).immediate();
  }

  findEventById(eventId) {
    return this.db
      .prepare('SELECT * FROM events WHERE id = ? AND deleted_at IS NULL')
      .get(eventId);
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

  incrementSeats(eventId, seats, timestamp) {
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`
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
}

module.exports = { BookingsRepository };

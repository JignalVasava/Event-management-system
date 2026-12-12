function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

class EventsRepository {
  constructor(db) {
    this.db = db;
  }

  findById(id, { includeDeleted = false } = {}) {
    const query = includeDeleted
      ? 'SELECT * FROM events WHERE id = ?'
      : 'SELECT * FROM events WHERE id = ? AND deleted_at IS NULL';
    return this.db.prepare(query).get(id);
  }

  findByCode(eventCode) {
    return this.db.prepare('SELECT * FROM events WHERE event_code = ?').get(eventCode);
  }

  findUpcoming(nowIso) {
    return this.db
      .prepare(
        `SELECT * FROM events
         WHERE deleted_at IS NULL AND event_datetime > ?
         ORDER BY event_datetime ASC, id ASC`
      )
      .all(nowIso);
  }

  findAllForAdmin({ includeDeleted = false } = {}) {
    const whereClause = includeDeleted ? '' : 'WHERE deleted_at IS NULL';
    return this.db
      .prepare(`SELECT * FROM events ${whereClause} ORDER BY event_datetime ASC, id ASC`)
      .all();
  }

  searchUpcoming(filters, nowIso) {
    const clauses = ['deleted_at IS NULL', 'event_datetime > ?'];
    const params = [nowIso];

    if (filters.name) {
      clauses.push("LOWER(name) LIKE LOWER(?) ESCAPE '\\'");
      params.push(`%${escapeLikePattern(filters.name)}%`);
    }

    if (filters.venue) {
      clauses.push("LOWER(venue) LIKE LOWER(?) ESCAPE '\\'");
      params.push(`%${escapeLikePattern(filters.venue)}%`);
    }

    if (filters.category) {
      clauses.push('LOWER(category) = LOWER(?)');
      params.push(filters.category);
    }

    if (filters.startDate) {
      clauses.push('event_datetime >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      clauses.push('event_datetime <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPricePaise !== undefined) {
      clauses.push('ticket_price >= ?');
      params.push(filters.minPricePaise);
    }

    if (filters.maxPricePaise !== undefined) {
      clauses.push('ticket_price <= ?');
      params.push(filters.maxPricePaise);
    }

    const sql = `
      SELECT * FROM events
      WHERE ${clauses.join(' AND ')}
      ORDER BY event_datetime ASC, id ASC
    `;
    return this.db.prepare(sql).all(...params);
  }

  create({
    eventCode,
    name,
    description,
    venue,
    category,
    eventDateTime,
    ticketPricePaise,
    seatsAvailable,
    imageUrl,
    timestamp,
  }) {
    const result = this.db
      .prepare(
        `INSERT INTO events (
           event_code, name, description, venue, category,
           event_datetime, ticket_price, seats_available, image_url,
           created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        eventCode,
        name,
        description,
        venue,
        category,
        eventDateTime,
        ticketPricePaise,
        seatsAvailable,
        imageUrl,
        timestamp,
        timestamp
      );

    return this.findById(Number(result.lastInsertRowid), { includeDeleted: true });
  }

  update(
    id,
    { eventCode, name, description, venue, category, eventDateTime, ticketPricePaise, imageUrl, timestamp }
  ) {
    const result = this.db
      .prepare(
        `UPDATE events
         SET event_code = ?,
             name = ?,
             description = ?,
             venue = ?,
             category = ?,
             event_datetime = ?,
             ticket_price = ?,
             image_url = ?,
             updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`
      )
      .run(
        eventCode,
        name,
        description,
        venue,
        category,
        eventDateTime,
        ticketPricePaise,
        imageUrl,
        timestamp,
        id
      );

    if (result.changes === 0) {
      return undefined;
    }

    return this.findById(id);
  }

  softDelete(id, timestamp) {
    const result = this.db
      .prepare(
        `UPDATE events
         SET deleted_at = ?, updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`
      )
      .run(timestamp, timestamp, id);

    return result.changes > 0;
  }
}

module.exports = { EventsRepository };

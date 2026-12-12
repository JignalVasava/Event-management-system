const { BookingsService } = require('../../src/modules/bookings/bookings.service');
const { createFixedClock } = require('../../src/utils/clock');
const { createTestUser } = require('../helpers/authHelper');
const { createTempTestDb } = require('../helpers/testDb');

describe('Booking transaction atomicity & rollback', () => {
  let handle;

  beforeEach(() => {
    handle = createTempTestDb();
  });

  afterEach(() => {
    handle.cleanup();
  });

  it('rolls back seat decrement when booking insertion fails inside the transaction', async () => {
    const { user } = await createTestUser(handle.db, {
      name: 'Rollback Tester',
      email: 'rollback@spark.edu',
      role: 'USER',
    });

    const now = '2026-12-10T10:00:00.000Z';
    const eventInsert = handle.db
      .prepare(
        `INSERT INTO events (
           event_code, name, description, venue, category,
           event_datetime, ticket_price, seats_available, image_url, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        'SPK-ROLL-1',
        'Rollback Event',
        '',
        'Hall A',
        'Workshop',
        '2026-12-20T10:00:00.000Z',
        50000,
        15,
        '',
        now,
        now
      );
    const eventId = Number(eventInsert.lastInsertRowid);

    // Inject a DB trigger that simulates a failure during booking insertion
    handle.db.exec(`
      CREATE TRIGGER fail_booking_insert
      BEFORE INSERT ON bookings
      BEGIN
        SELECT RAISE(ABORT, 'Simulated booking insert failure');
      END;
    `);

    const service = new BookingsService(handle.db, createFixedClock(now));

    expect(() => service.bookTickets({ userId: user.id, eventId, tickets: 4 })).toThrow(
      /Simulated booking insert failure/
    );

    const dbEvent = handle.db
      .prepare('SELECT seats_available FROM events WHERE id = ?')
      .get(eventId);
    expect(dbEvent.seats_available).toBe(15);

    const bookingsCount = handle.db.prepare('SELECT COUNT(*) as cnt FROM bookings').get().cnt;
    expect(bookingsCount).toBe(0);
  });
});

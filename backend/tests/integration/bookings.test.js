const request = require('supertest');
const { createApp } = require('../../src/app');
const { createControllableClock } = require('../../src/utils/clock');
const { createTestUser } = require('../helpers/authHelper');
const { createTempTestDb } = require('../helpers/testDb');

const TEST_JWT_SECRET = 'test-only-jwt-secret-must-be-at-least-32-chars';

describe('Booking & Seat Inventory API', () => {
  let handle;
  let clock;
  let app;
  let adminToken;
  let userToken;
  let secondUserToken;

  beforeEach(async () => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.BCRYPT_ROUNDS = '4';

    handle = createTempTestDb();
    clock = createControllableClock('2026-12-10T10:00:00.000Z');
    app = createApp({ db: handle.db, clock });

    ({ token: adminToken } = await createTestUser(handle.db, {
      name: 'Admin User',
      email: 'admin@spark.edu',
      role: 'ADMIN',
    }));

    ({ token: userToken } = await createTestUser(handle.db, {
      name: 'Student One',
      email: 'one@spark.edu',
      role: 'USER',
    }));

    ({ token: secondUserToken } = await createTestUser(handle.db, {
      name: 'Student Two',
      email: 'two@spark.edu',
      role: 'USER',
    }));
  });

  afterEach(() => {
    handle.cleanup();
  });

  async function seedEvent(overrides = {}) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SPK-BOOK-01',
        name: 'Rangtaali Garba Night',
        description: 'Campus navratri night',
        venue: 'Central Ground',
        category: 'Garba Night',
        eventDateTime: '2026-12-20T18:00:00.000Z',
        ticketPrice: 499.5,
        seatsAvailable: 10,
        imageUrl: '',
        ...overrides,
      });
    return res.body.event;
  }

  describe('POST /api/events/:id/book', () => {
    it('books a single ticket, decrements seats, and records snapshot price', async () => {
      const event = await seedEvent({ seatsAvailable: 10, ticketPrice: 499.5 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        id: expect.any(Number),
        eventId: event.id,
        tickets: 1,
        unitPriceAtBooking: 499.5,
        totalPrice: 499.5,
        status: 'confirmed',
        bookedAt: '2026-12-10T10:00:00.000Z',
        cancelledAt: null,
      });
      expect(res.body.event.seatsAvailable).toBe(9);
    });

    it('books multiple tickets and preserves booking price when event price later changes', async () => {
      const event = await seedEvent({ seatsAvailable: 10, ticketPrice: 350.25 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking.totalPrice).toBe(1050.75);
      expect(bookRes.body.event.seatsAvailable).toBe(7);

      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: event.eventCode,
          name: event.name,
          venue: event.venue,
          category: event.category,
          eventDateTime: event.eventDateTime,
          ticketPrice: 900,
        });

      const dbBooking = handle.db
        .prepare('SELECT unit_price_at_booking, total_price FROM bookings WHERE id = ?')
        .get(bookRes.body.booking.id);
      expect(dbBooking.unit_price_at_booking).toBe(35025);
      expect(dbBooking.total_price).toBe(105075);
    });

    it('rejects zero, negative, fractional, missing, and non-numeric ticket quantities without changing seats', async () => {
      const event = await seedEvent({ seatsAvailable: 10 });
      const invalidPayloads = [
        { tickets: 0 },
        { tickets: -2 },
        { tickets: 1.5 },
        {},
        { tickets: 'two' },
        { tickets: null },
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send(payload);
        expect(res.status).toBe(400);
      }

      const dbEvent = handle.db
        .prepare('SELECT seats_available FROM events WHERE id = ?')
        .get(event.id);
      expect(dbEvent.seats_available).toBe(10);
    });

    it('rejects booking more tickets than available and sold-out events without changing seats', async () => {
      const limitedEvent = await seedEvent({ eventCode: 'SPK-LIM-1', seatsAvailable: 2 });
      const excessRes = await request(app)
        .post(`/api/events/${limitedEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });
      expect(excessRes.status).toBe(409);

      const dbLimited = handle.db
        .prepare('SELECT seats_available FROM events WHERE id = ?')
        .get(limitedEvent.id);
      expect(dbLimited.seats_available).toBe(2);

      const soldOutEvent = await seedEvent({ eventCode: 'SPK-OUT-1', seatsAvailable: 0 });
      const soldOutRes = await request(app)
        .post(`/api/events/${soldOutEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(soldOutRes.status).toBe(409);
    });

    it('rejects booking for past events and at the exact event start time', async () => {
      const pastEvent = await seedEvent({
        eventCode: 'SPK-PAST-BK',
        eventDateTime: '2026-12-09T18:00:00.000Z',
        seatsAvailable: 10,
      });

      const pastRes = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(pastRes.status).toBe(409);

      const exactEvent = await seedEvent({
        eventCode: 'SPK-EXACT-BK',
        eventDateTime: '2026-12-10T10:00:00.000Z',
        seatsAvailable: 10,
      });

      const exactRes = await request(app)
        .post(`/api/events/${exactEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(exactRes.status).toBe(409);

      const dbExact = handle.db
        .prepare('SELECT seats_available FROM events WHERE id = ?')
        .get(exactEvent.id);
      expect(dbExact.seats_available).toBe(10);
    });

    it('returns 404 when booking a non-existent or soft-deleted event', async () => {
      const missingRes = await request(app)
        .post('/api/events/99999/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(missingRes.status).toBe(404);

      const event = await seedEvent({ eventCode: 'SPK-DEL-BK' });
      await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      const deletedRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(deletedRes.status).toBe(404);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const event = await seedEvent({ eventCode: 'SPK-CONC-1', seatsAvailable: 5 });

      const requests = [userToken, secondUserToken, userToken, secondUserToken, userToken].map(
        (token) =>
          request(app)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${token}`)
            .send({ tickets: 3 })
      );

      const responses = await Promise.all(requests);
      const successes = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409);

      expect(successes).toHaveLength(1);
      expect(conflicts).toHaveLength(4);

      const dbEvent = handle.db
        .prepare('SELECT seats_available FROM events WHERE id = ?')
        .get(event.id);
      expect(dbEvent.seats_available).toBe(2);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to add seats and preserves concurrent bookings', async () => {
      const event = await seedEvent({ eventCode: 'SPK-SEAT-1', seatsAvailable: 10 });

      const [addRes, bookRes] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: 50 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 4 }),
      ]);

      expect(addRes.status).toBe(200);
      expect(bookRes.status).toBe(201);

      const dbEvent = handle.db
        .prepare('SELECT seats_available FROM events WHERE id = ?')
        .get(event.id);
      expect(dbEvent.seats_available).toBe(56);
    });

    it('rejects regular USER adding seats with 403', async () => {
      const event = await seedEvent({ eventCode: 'SPK-SEAT-2', seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 25 });

      expect(res.status).toBe(403);
    });

    it('rejects zero, negative, fractional, and invalid seat quantities with 400 and 404 for missing event', async () => {
      const event = await seedEvent({ eventCode: 'SPK-SEAT-3', seatsAvailable: 10 });

      for (const payload of [{ seats: 0 }, { seats: -5 }, { seats: 2.5 }, {}, { seats: 'ten' }]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send(payload);
        expect(res.status).toBe(400);
      }

      const missingRes = await request(app)
        .post('/api/events/99999/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(missingRes.status).toBe(404);
    });
  });
});

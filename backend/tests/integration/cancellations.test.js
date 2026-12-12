const request = require('supertest');
const { createApp } = require('../../src/app');
const { createControllableClock } = require('../../src/utils/clock');
const { createTestUser } = require('../helpers/authHelper');
const { createTempTestDb } = require('../helpers/testDb');

const TEST_JWT_SECRET = 'test-only-jwt-secret-must-be-at-least-32-chars';

describe('My Bookings & Cancellation API', () => {
  let handle;
  let clock;
  let app;
  let adminToken;
  let userOneToken;
  let userTwoToken;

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

    ({ token: userOneToken } = await createTestUser(handle.db, {
      name: 'User One',
      email: 'user1@spark.edu',
      role: 'USER',
    }));

    ({ token: userTwoToken } = await createTestUser(handle.db, {
      name: 'User Two',
      email: 'user2@spark.edu',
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
        eventCode: 'SPK-CAN-01',
        name: 'Euphoria College Fest',
        description: 'Annual cultural fest',
        venue: 'Main Ground',
        category: 'College Festival',
        eventDateTime: '2026-12-20T18:00:00.000Z',
        ticketPrice: 300,
        seatsAvailable: 20,
        imageUrl: 'https://images.example.com/euphoria.jpg',
        ...overrides,
      });
    return res.body.event;
  }

  describe('GET /api/bookings/me', () => {
    it('returns empty array when user has no bookings and rejects unauthenticated calls', async () => {
      const unauth = await request(app).get('/api/bookings/me');
      expect(unauth.status).toBe(401);

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toEqual([]);
    });

    it('returns only the authenticated user bookings with event details, including confirmed and cancelled', async () => {
      const eventA = await seedEvent({ eventCode: 'SPK-MY-A', name: 'Event Alpha', ticketPrice: 200 });
      const eventB = await seedEvent({ eventCode: 'SPK-MY-B', name: 'Event Beta', ticketPrice: 400 });

      const b1 = await request(app)
        .post(`/api/events/${eventA.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${eventB.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });

      // Another user's booking must not appear in userOne's list
      await request(app)
        .post(`/api/events/${eventA.id}/book`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ tickets: 3 });

      await request(app)
        .post(`/api/bookings/${b1.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(2);
      const statuses = res.body.bookings.map((b) => b.status).sort();
      expect(statuses).toEqual(['cancelled', 'confirmed']);

      const first = res.body.bookings.find((b) => b.id === b1.body.booking.id);
      expect(first.event).toMatchObject({
        id: eventA.id,
        eventCode: 'SPK-MY-A',
        name: 'Event Alpha',
        venue: 'Main Ground',
        category: 'College Festival',
        eventDateTime: '2026-12-20T18:00:00.000Z',
      });
      expect(first.totalPrice).toBe(400);
      expect(first.cancelledAt).toBeTruthy();
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('allows booking owner to cancel before event starts, restores seats, and preserves history', async () => {
      const event = await seedEvent({ seatsAvailable: 20 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 4 });

      clock.setTime('2026-12-15T12:00:00.000Z');
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect(cancelRes.body.booking.cancelledAt).toBe('2026-12-15T12:00:00.000Z');
      expect(cancelRes.body.event.seatsAvailable).toBe(20);

      const dbEvent = handle.db
        .prepare('SELECT seats_available FROM events WHERE id = ?')
        .get(event.id);
      expect(dbEvent.seats_available).toBe(20);

      const dbBooking = handle.db
        .prepare('SELECT status, cancelled_at FROM bookings WHERE id = ?')
        .get(bookRes.body.booking.id);
      expect(dbBooking.status).toBe('cancelled');
      expect(dbBooking.cancelled_at).toBe('2026-12-15T12:00:00.000Z');
    });

    it('rejects another user cancelling the booking with 403 without changing seats', async () => {
      const event = await seedEvent({ seatsAvailable: 20 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userTwoToken}`);

      expect(cancelRes.status).toBe(403);

      const dbEvent = handle.db
        .prepare('SELECT seats_available FROM events WHERE id = ?')
        .get(event.id);
      expect(dbEvent.seats_available).toBe(17);
    });

    it('rejects cancellation at the exact event start time and after the event starts', async () => {
      const event = await seedEvent({
        eventDateTime: '2026-12-20T18:00:00.000Z',
        seatsAvailable: 20,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      // Exact start time
      clock.setTime('2026-12-20T18:00:00.000Z');
      const exactRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(exactRes.status).toBe(409);

      // After start time
      clock.setTime('2026-12-20T18:05:00.000Z');
      const afterRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(afterRes.status).toBe(409);

      const dbEvent = handle.db
        .prepare('SELECT seats_available FROM events WHERE id = ?')
        .get(event.id);
      expect(dbEvent.seats_available).toBe(18);
    });

    it('rejects double cancellation and prevents concurrent double seat restoration', async () => {
      const event = await seedEvent({ seatsAvailable: 20 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 5 });

      const concurrent = [1, 2, 3, 4].map(() =>
        request(app)
          .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
          .set('Authorization', `Bearer ${userOneToken}`)
      );

      const responses = await Promise.all(concurrent);
      expect(responses.filter((r) => r.status === 200)).toHaveLength(1);
      expect(responses.filter((r) => r.status === 409)).toHaveLength(3);

      const sequentialDup = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(sequentialDup.status).toBe(409);

      const dbEvent = handle.db
        .prepare('SELECT seats_available FROM events WHERE id = ?')
        .get(event.id);
      expect(dbEvent.seats_available).toBe(20);
    });

    it('returns 404 for cancelling a non-existent booking', async () => {
      const res = await request(app)
        .post('/api/bookings/99999/cancel')
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(res.status).toBe(404);
    });
  });
});

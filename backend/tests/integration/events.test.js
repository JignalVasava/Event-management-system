const request = require('supertest');
const { createApp } = require('../../src/app');
const { createControllableClock } = require('../../src/utils/clock');
const { createTestUser } = require('../helpers/authHelper');
const { createTempTestDb } = require('../helpers/testDb');

const TEST_JWT_SECRET = 'test-only-jwt-secret-must-be-at-least-32-chars';

describe('Events Management & Search API', () => {
  let handle;
  let clock;
  let app;
  let adminToken;
  let userToken;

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
      name: 'Regular Student',
      email: 'student@spark.edu',
      role: 'USER',
    }));
  });

  afterEach(() => {
    handle.cleanup();
  });

  const sampleEvent = {
    eventCode: 'SPK-NEON-01',
    name: 'Neon Pulse Live Concert',
    description: 'High-energy electronic music festival under the stars.',
    venue: 'Main Amphitheatre',
    category: 'Concert',
    eventDateTime: '2026-12-20T18:30:00.000Z',
    ticketPrice: 499.5,
    seatsAvailable: 120,
    imageUrl: 'https://images.example.com/neon-pulse.jpg',
  };

  describe('POST /api/events', () => {
    it('allows ADMIN to create an event and stores ticket price in paise', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        id: expect.any(Number),
        eventCode: 'SPK-NEON-01',
        name: 'Neon Pulse Live Concert',
        description: sampleEvent.description,
        venue: 'Main Amphitheatre',
        category: 'Concert',
        eventDateTime: '2026-12-20T18:30:00.000Z',
        ticketPrice: 499.5,
        seatsAvailable: 120,
        imageUrl: sampleEvent.imageUrl,
      });

      const dbRow = handle.db
        .prepare('SELECT ticket_price, seats_available FROM events WHERE id = ?')
        .get(res.body.event.id);
      expect(dbRow.ticket_price).toBe(49950);
      expect(dbRow.seats_available).toBe(120);
    });

    it('rejects regular USER creating an event with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(sampleEvent);

      expect(res.status).toBe(403);
    });

    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/events').send(sampleEvent);
      expect(res.status).toBe(401);
    });

    it('rejects duplicate eventCode with 409', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent, name: 'Different Name' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.code).toBe('EVENT_CODE_EXISTS');
    });

    it('rejects invalid event fields with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: '',
          name: '',
          venue: '',
          category: '',
          eventDateTime: 'not-a-date',
          ticketPrice: -50,
          seatsAvailable: -5,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/events & GET /api/events/:id & GET /api/admin/events', () => {
    it('returns upcoming non-deleted events and excludes past events for regular users', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...sampleEvent,
          eventCode: 'SPK-PAST-01',
          name: 'Past Hackathon',
          eventDateTime: '2026-12-09T18:00:00.000Z',
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...sampleEvent,
          eventCode: 'SPK-FUT-02',
          name: 'Future Later Event',
          eventDateTime: '2026-12-25T18:00:00.000Z',
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...sampleEvent,
          eventCode: 'SPK-FUT-01',
          name: 'Future Sooner Event',
          eventDateTime: '2026-12-15T18:00:00.000Z',
        });

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.events).toHaveLength(2);
      expect(listRes.body.events.map((e) => e.eventCode)).toEqual(['SPK-FUT-01', 'SPK-FUT-02']);

      const adminListRes = await request(app)
        .get('/api/admin/events')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(adminListRes.status).toBe(200);
      expect(adminListRes.body.events).toHaveLength(3);
    });

    it('rejects unauthenticated GET /api/events and GET /api/events/:id with 401', async () => {
      const res1 = await request(app).get('/api/events');
      const res2 = await request(app).get('/api/events/1');
      expect(res1.status).toBe(401);
      expect(res2.status).toBe(401);
    });

    it('returns event details by ID and 404 for non-existent event', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      const getRes = await request(app)
        .get(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.event.eventCode).toBe('SPK-NEON-01');

      const missingRes = await request(app)
        .get('/api/events/99999')
        .set('Authorization', `Bearer ${userToken}`);
      expect(missingRes.status).toBe(404);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const eventsToSeed = [
        {
          eventCode: 'SPK-CON-1',
          name: 'Neon Pulse Concert',
          venue: 'Main Amphitheatre',
          category: 'Concert',
          eventDateTime: '2026-12-18T19:00:00.000Z',
          ticketPrice: 500,
          seatsAvailable: 100,
        },
        {
          eventCode: 'SPK-GAR-1',
          name: 'Rangtaali Garba Night',
          venue: 'Central Ground',
          category: 'Garba Night',
          eventDateTime: '2026-12-22T20:00:00.000Z',
          ticketPrice: 250,
          seatsAvailable: 300,
        },
        {
          eventCode: 'SPK-HAC-1',
          name: 'HackSpark 24h',
          venue: 'Innovation Center',
          category: 'Hackathon',
          eventDateTime: '2026-12-28T09:00:00.000Z',
          ticketPrice: 0,
          seatsAvailable: 80,
        },
        {
          eventCode: 'SPK-PAST-X',
          name: 'Past Concert',
          venue: 'Main Amphitheatre',
          category: 'Concert',
          eventDateTime: '2026-12-01T19:00:00.000Z',
          ticketPrice: 300,
          seatsAvailable: 50,
        },
      ];

      for (const evt of eventsToSeed) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters by name, venue, category, date range, price range, and combined criteria while excluding past events', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=Rangtaali')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events.map((e) => e.eventCode)).toEqual(['SPK-GAR-1']);

      const byVenue = await request(app)
        .get('/api/events/search?venue=Amphitheatre')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events.map((e) => e.eventCode)).toEqual(['SPK-CON-1']);

      const byCategory = await request(app)
        .get('/api/events/search?category=Hackathon')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events.map((e) => e.eventCode)).toEqual(['SPK-HAC-1']);

      const byDate = await request(app)
        .get('/api/events/search?startDate=2026-12-20T00:00:00.000Z&endDate=2026-12-25T23:59:59.000Z')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.events.map((e) => e.eventCode)).toEqual(['SPK-GAR-1']);

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=200&maxPrice=500')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events.map((e) => e.eventCode)).toEqual(['SPK-CON-1', 'SPK-GAR-1']);

      const combined = await request(app)
        .get('/api/events/search?category=Concert&minPrice=400&venue=Main')
        .set('Authorization', `Bearer ${userToken}`);
      expect(combined.status).toBe(200);
      expect(combined.body.events.map((e) => e.eventCode)).toEqual(['SPK-CON-1']);
    });

    it('rejects invalid date ranges and price ranges with 400', async () => {
      const badDates = await request(app)
        .get('/api/events/search?startDate=2026-12-25T00:00:00.000Z&endDate=2026-12-20T00:00:00.000Z')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badDates.status).toBe(400);

      const badPrices = await request(app)
        .get('/api/events/search?minPrice=500&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badPrices.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows ADMIN to update an event while keeping its own eventCode, and rejects duplicate eventCode from another event', async () => {
      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent, eventCode: 'SPK-OTHER-02', name: 'Other Event' });

      const keepSameCode = await request(app)
        .put(`/api/events/${first.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SPK-NEON-01',
          name: 'Neon Pulse Updated',
          description: 'Updated description',
          venue: 'Grand Arena',
          category: 'Concert',
          eventDateTime: '2026-12-21T19:00:00.000Z',
          ticketPrice: 650,
          imageUrl: '',
        });

      expect(keepSameCode.status).toBe(200);
      expect(keepSameCode.body.event.name).toBe('Neon Pulse Updated');
      expect(keepSameCode.body.event.ticketPrice).toBe(650);
      expect(keepSameCode.body.event.seatsAvailable).toBe(120);

      const conflictCode = await request(app)
        .put(`/api/events/${first.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: second.body.event.eventCode,
          name: 'Neon Pulse Conflict',
          venue: 'Grand Arena',
          category: 'Concert',
          eventDateTime: '2026-12-21T19:00:00.000Z',
          ticketPrice: 650,
        });

      expect(conflictCode.status).toBe(409);
      expect(conflictCode.body.error.code).toBe('EVENT_CODE_EXISTS');
    });

    it('allows ADMIN to soft-delete an event and excludes it from public listings while preserving DB record', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      const delRes = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(200);

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body.events).toHaveLength(0);

      const getRes = await request(app)
        .get(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(getRes.status).toBe(404);

      const dbRow = handle.db
        .prepare('SELECT deleted_at FROM events WHERE id = ?')
        .get(created.body.event.id);
      expect(dbRow.deleted_at).toBeTruthy();
    });

    it('rejects regular USER updating or deleting events with 403 and returns 404 for non-existent events', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      const userPut = await request(app)
        .put(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(sampleEvent);
      expect(userPut.status).toBe(403);

      const userDel = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDel.status).toBe(403);

      const missingPut = await request(app)
        .put('/api/events/99999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);
      expect(missingPut.status).toBe(404);

      const missingDel = await request(app)
        .delete('/api/events/99999')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingDel.status).toBe(404);
    });

    it('returns soft-deleted events in GET /api/admin/events only when includeDeleted=true', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      const activeOnly = await request(app)
        .get('/api/admin/events')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(activeOnly.status).toBe(200);
      expect(activeOnly.body.events).toHaveLength(0);

      const withDeleted = await request(app)
        .get('/api/admin/events?includeDeleted=true')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(withDeleted.status).toBe(200);
      expect(withDeleted.body.events).toHaveLength(1);
      expect(withDeleted.body.events[0].deletedAt).toBeTruthy();
    });
  });

  describe('POST /api/events/upload-image', () => {
    it('allows ADMIN to upload a valid PNG image and serves it statically', async () => {
      const tinyPngBase64 =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

      const res = await request(app)
        .post('/api/events/upload-image')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          filename: 'poster.png',
          mimeType: 'image/png',
          dataBase64: tinyPngBase64,
        });

      expect(res.status).toBe(201);
      expect(res.body.imageUrl).toMatch(/\/uploads\/.+\.png$/);

      const uploadedPath = new URL(res.body.imageUrl).pathname;
      const fetchRes = await request(app).get(uploadedPath);
      expect(fetchRes.status).toBe(200);
    });

    it('rejects non-admin image uploads with 403 and invalid mime types with 400', async () => {
      const userRes = await request(app)
        .post('/api/events/upload-image')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          filename: 'poster.png',
          mimeType: 'image/png',
          dataBase64: 'AAAA',
        });
      expect(userRes.status).toBe(403);

      const badMime = await request(app)
        .post('/api/events/upload-image')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          filename: 'script.svg',
          mimeType: 'image/svg+xml',
          dataBase64: 'AAAA',
        });
      expect(badMime.status).toBe(400);
    });
  });
});

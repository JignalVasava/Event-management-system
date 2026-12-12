import request from 'supertest';
import { createApp } from '../../src/app';
import { createTempTestDb, TempDatabaseHandle } from '../helpers/testDb';

describe('GET /api/health', () => {
  let handle: TempDatabaseHandle;

  beforeEach(() => {
    handle = createTempTestDb();
  });

  afterEach(() => {
    handle.cleanup();
  });

  it('returns 200 OK with service metadata', async () => {
    const app = createApp({ db: handle.db });
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: 'ok',
      service: 'spark-api',
    });
  });

  it('returns 404 with consistent error envelope for unknown routes', async () => {
    const app = createApp({ db: handle.db });
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'API endpoint not found',
      },
    });
  });
});

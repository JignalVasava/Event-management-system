import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createTempTestDb, TempDatabaseHandle } from '../helpers/testDb';

const TEST_JWT_SECRET = 'test-only-jwt-secret-must-be-at-least-32-chars';

describe('Authentication & Authorization API', () => {
  let handle: TempDatabaseHandle;

  beforeEach(() => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.BCRYPT_ROUNDS = '4';
    handle = createTempTestDb();
  });

  afterEach(() => {
    handle.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new USER, hashes password with bcrypt, and never exposes password_hash', async () => {
      const app = createApp({ db: handle.db });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Aarav Patel',
        email: 'Aarav@Campus.edu',
        password: 'StrongPassword123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: 'Aarav Patel',
        email: 'aarav@campus.edu',
        role: 'USER',
        createdAt: expect.any(String),
      });
      expect(res.body.user.password_hash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();

      const dbUser = handle.db
        .prepare('SELECT email, password_hash, role FROM users WHERE id = ?')
        .get(res.body.user.id) as { email: string; password_hash: string; role: string };

      expect(dbUser.email).toBe('aarav@campus.edu');
      expect(dbUser.role).toBe('USER');
      expect(dbUser.password_hash).not.toBe('StrongPassword123!');
      expect(await bcrypt.compare('StrongPassword123!', dbUser.password_hash)).toBe(true);
    });

    it('prevents privilege escalation when a client attempts to register with role ADMIN', async () => {
      const app = createApp({ db: handle.db });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@campus.edu',
        password: 'StrongPassword123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');

      const dbUser = handle.db
        .prepare('SELECT role FROM users WHERE email = ?')
        .get('sneaky@campus.edu') as { role: string };
      expect(dbUser.role).toBe('USER');
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      const app = createApp({ db: handle.db });

      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'student@campus.edu',
        password: 'StrongPassword123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'STUDENT@campus.edu',
        password: 'AnotherPassword123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects invalid registration payloads with 400', async () => {
      const app = createApp({ db: handle.db });

      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      const app = createApp({ db: handle.db });
      await request(app).post('/api/auth/register').send({
        name: 'Diya Shah',
        email: 'diya@campus.edu',
        password: 'CorrectPassword123!',
      });
    });

    it('logs in with valid credentials and returns an expiring JWT and safe user object', async () => {
      const app = createApp({ db: handle.db });

      const res = await request(app).post('/api/auth/login').send({
        email: 'DIYA@campus.edu',
        password: 'CorrectPassword123!',
      });

      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: 'Diya Shah',
        email: 'diya@campus.edu',
        role: 'USER',
      });
      expect(res.body.user.password_hash).toBeUndefined();

      const decoded = jwt.verify(res.body.token, TEST_JWT_SECRET) as jwt.JwtPayload;
      expect(decoded.sub).toBe(String(res.body.user.id));
      expect(decoded.role).toBe('USER');
      expect(typeof decoded.exp).toBe('number');
    });

    it('rejects incorrect password with 401', async () => {
      const app = createApp({ db: handle.db });

      const res = await request(app).post('/api/auth/login').send({
        email: 'diya@campus.edu',
        password: 'WrongPassword123!',
      });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects unknown email with 401', async () => {
      const app = createApp({ db: handle.db });

      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@campus.edu',
        password: 'SomePassword123!',
      });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('JWT Middleware & GET /api/auth/me', () => {
    it('returns authenticated user when a valid Bearer JWT is provided', async () => {
      const app = createApp({ db: handle.db });
      await request(app).post('/api/auth/register').send({
        name: 'Kabir Mehta',
        email: 'kabir@campus.edu',
        password: 'StrongPassword123!',
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'kabir@campus.edu',
        password: 'StrongPassword123!',
      });

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.user).toEqual({
        id: expect.any(Number),
        name: 'Kabir Mehta',
        email: 'kabir@campus.edu',
        role: 'USER',
      });
    });

    it('rejects missing, malformed, invalid, and expired JWTs with 401', async () => {
      const app = createApp({ db: handle.db });

      const missingRes = await request(app).get('/api/auth/me');
      expect(missingRes.status).toBe(401);

      const malformedRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Token abc123');
      expect(malformedRes.status).toBe(401);

      const invalidRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(invalidRes.status).toBe(401);

      const expiredToken = jwt.sign(
        { sub: '1', email: 'kabir@campus.edu', role: 'USER' },
        TEST_JWT_SECRET,
        { expiresIn: -10 }
      );
      const expiredRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(expiredRes.status).toBe(401);
    });
  });
});

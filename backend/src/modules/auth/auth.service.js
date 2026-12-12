const bcrypt = require('bcrypt');
const { loadEnv } = require('../../config/env');
const { ConflictError, NotFoundError, UnauthorizedError } = require('../../utils/AppError');
const { systemClock } = require('../../utils/clock');
const { signAuthToken } = require('../../utils/jwt');

class AuthService {
  constructor(authRepository, clock = systemClock) {
    this.authRepository = authRepository;
    this.clock = clock;
  }

  async register(input) {
    const existing = this.authRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_ALREADY_EXISTS');
    }

    const { bcryptRounds } = loadEnv();
    const passwordHash = await bcrypt.hash(input.password, bcryptRounds);
    const nowIso = this.clock.now().toISOString();

    // Always enforce USER role server-side regardless of any client payload
    const created = this.authRepository.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'USER',
      timestamp: nowIso,
    });

    return this.toSafeUser(created, true);
  }

  async login(input) {
    const user = this.authRepository.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(input.password, user.password_hash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const token = signAuthToken({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

    return {
      token,
      user: this.toSafeUser(user, false),
    };
  }

  getProfile(userId) {
    const user = this.authRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User account not found');
    }
    return this.toSafeUser(user, false);
  }

  toSafeUser(user, includeCreatedAt) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      ...(includeCreatedAt ? { createdAt: user.created_at } : {}),
    };
  }
}

module.exports = { AuthService };

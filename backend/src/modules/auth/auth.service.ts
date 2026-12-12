import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { loadEnv } from '../../config/env';
import { SafeUser, UserEntity } from '../../types/domain';
import { ConflictError, NotFoundError, UnauthorizedError } from '../../utils/AppError';
import { Clock, systemClock } from '../../utils/clock';
import { AuthRepository } from './auth.repository';
import { LoginInput, RegisterInput } from './auth.schemas';

export interface AuthTokenResult {
  token: string;
  user: SafeUser;
}

export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly clock: Clock = systemClock
  ) {}

  async register(input: RegisterInput): Promise<SafeUser> {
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

  async login(input: LoginInput): Promise<AuthTokenResult> {
    const user = this.authRepository.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(input.password, user.password_hash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const { jwtSecret, jwtExpiresIn } = loadEnv();
    const token = jwt.sign(
      {
        name: user.name,
        email: user.email,
        role: user.role,
      },
      jwtSecret,
      {
        subject: String(user.id),
        expiresIn: jwtExpiresIn as SignOptions['expiresIn'],
      }
    );

    return {
      token,
      user: this.toSafeUser(user, false),
    };
  }

  getProfile(userId: number): SafeUser {
    const user = this.authRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User account not found');
    }
    return this.toSafeUser(user, false);
  }

  private toSafeUser(user: UserEntity, includeCreatedAt: boolean): SafeUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      ...(includeCreatedAt ? { createdAt: user.created_at } : {}),
    };
  }
}

import dotenv from 'dotenv';
import path from 'path';

// Load backend/.env first if present, then root .env as fallback
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export interface EnvConfig {
  nodeEnv: string;
  port: number;
  databasePath: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
  corsOrigin: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

export function loadEnv(): EnvConfig {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const jwtSecret =
    process.env.JWT_SECRET ??
    (nodeEnv === 'test' ? 'test-only-jwt-secret-must-be-at-least-32-chars' : '');

  if (!jwtSecret || jwtSecret.length < 16) {
    throw new Error('JWT_SECRET environment variable must be set (minimum 16 characters).');
  }

  return {
    nodeEnv,
    port: parsePositiveInt(process.env.PORT, 5000),
    databasePath: process.env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data', 'spark.db'),
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
    bcryptRounds: parsePositiveInt(process.env.BCRYPT_ROUNDS, nodeEnv === 'test' ? 4 : 10),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    adminName: process.env.ADMIN_NAME ?? 'SPARK Admin',
    adminEmail: process.env.ADMIN_EMAIL ?? '',
    adminPassword: process.env.ADMIN_PASSWORD ?? '',
  };
}

import Database from 'better-sqlite3';
import { UserEntity, UserRole } from '../../types/domain';

export interface CreateUserParams {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  timestamp: string;
}

export class AuthRepository {
  constructor(private readonly db: Database.Database) {}

  findByEmail(email: string): UserEntity | undefined {
    return this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as UserEntity | undefined;
  }

  findById(id: number): UserEntity | undefined {
    return this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(id) as UserEntity | undefined;
  }

  createUser(params: CreateUserParams): UserEntity {
    const stmt = this.db.prepare(`
      INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      params.name,
      params.email,
      params.passwordHash,
      params.role,
      params.timestamp,
      params.timestamp
    );

    return this.findById(Number(result.lastInsertRowid))!;
  }
}

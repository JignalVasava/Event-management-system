import bcrypt from 'bcrypt';
import { openDatabase } from '../config/database';
import { loadEnv } from '../config/env';
import { runMigrations } from './migrate';

async function seedAdmin(): Promise<void> {
  const env = loadEnv();
  if (!env.adminEmail || !env.adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be configured in environment variables.');
  }
  if (env.adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  const normalizedEmail = env.adminEmail.trim().toLowerCase();
  const db = openDatabase(env.databasePath);

  try {
    runMigrations(db);
    const existing = db
      .prepare('SELECT id, role FROM users WHERE email = ?')
      .get(normalizedEmail) as { id: number; role: string } | undefined;

    if (existing) {
      console.log(`Admin account already exists for ${normalizedEmail} (role: ${existing.role}).`);
      return;
    }

    const passwordHash = await bcrypt.hash(env.adminPassword, env.bcryptRounds);
    const nowIso = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
      VALUES (?, ?, ?, 'ADMIN', ?, ?)
    `).run(env.adminName.trim(), normalizedEmail, passwordHash, nowIso, nowIso);

    console.log(`Seeded ADMIN account for ${normalizedEmail}.`);
  } finally {
    db.close();
  }
}

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err);
  process.exit(1);
});

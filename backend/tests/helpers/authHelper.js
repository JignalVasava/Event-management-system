const bcrypt = require('bcrypt');
const { signAuthToken } = require('../../src/utils/jwt');

async function createTestUser(db, { name = 'Test User', email, password = 'Password123!', role = 'USER' }) {
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, 4);
  const nowIso = new Date().toISOString();

  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(name, normalizedEmail, passwordHash, role, nowIso, nowIso);

  const user = {
    id: Number(result.lastInsertRowid),
    name,
    email: normalizedEmail,
    role,
  };

  const token = signAuthToken(user);
  return { user, token };
}

module.exports = { createTestUser };

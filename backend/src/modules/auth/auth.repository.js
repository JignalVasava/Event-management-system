class AuthRepository {
  constructor(db) {
    this.db = db;
  }

  findByEmail(email) {
    return this.db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  }

  findById(id) {
    return this.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  }

  createUser({ name, email, passwordHash, role, timestamp }) {
    const stmt = this.db.prepare(`
      INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(name, email, passwordHash, role, timestamp, timestamp);
    return this.findById(Number(result.lastInsertRowid));
  }
}

module.exports = { AuthRepository };

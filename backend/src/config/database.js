const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

/**
 * Opens a persistent file-based SQLite connection with foreign-key enforcement,
 * WAL journaling for concurrency, and a busy timeout to handle write contention.
 */
function openDatabase(databasePath) {
  const resolvedPath = path.resolve(databasePath);
  const dir = path.dirname(resolvedPath);
  fs.mkdirSync(dir, { recursive: true });

  const db = new Database(resolvedPath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 5000');

  return db;
}

module.exports = { openDatabase };

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

/**
 * Opens a persistent file-based SQLite connection with foreign-key enforcement,
 * WAL journaling for concurrency, and a busy timeout to handle write contention.
 */
export function openDatabase(databasePath: string): Database.Database {
  const resolvedPath = path.resolve(databasePath);
  const dir = path.dirname(resolvedPath);
  fs.mkdirSync(dir, { recursive: true });

  const db = new Database(resolvedPath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 5000');

  return db;
}

import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { openDatabase } from '../../src/config/database';
import { runMigrations } from '../../src/db/migrate';

export interface TempDatabaseHandle {
  db: Database.Database;
  dbPath: string;
  cleanup: () => void;
}

/**
 * Creates an isolated temporary file-based SQLite database for a test suite
 * and runs all migrations on it.
 */
export function createTempTestDb(): TempDatabaseHandle {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spark-test-'));
  const dbPath = path.join(tempDir, 'test.sqlite');
  const db = openDatabase(dbPath);
  runMigrations(db);

  return {
    db,
    dbPath,
    cleanup: () => {
      if (db.open) {
        db.close();
      }
      fs.rmSync(tempDir, { recursive: true, force: true });
    },
  };
}

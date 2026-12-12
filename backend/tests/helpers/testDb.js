const fs = require('fs');
const os = require('os');
const path = require('path');
const { openDatabase } = require('../../src/config/database');
const { runMigrations } = require('../../src/db/migrate');

/**
 * Creates an isolated temporary file-based SQLite database for a test suite
 * and runs all migrations on it.
 */
function createTempTestDb() {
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

module.exports = { createTempTestDb };

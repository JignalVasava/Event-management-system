const { openDatabase } = require('../config/database');
const { loadEnv } = require('../config/env');
const { runMigrations } = require('./migrate');

const env = loadEnv();
const db = openDatabase(env.databasePath);

try {
  const applied = runMigrations(db);
  if (applied.length === 0) {
    console.log('No pending migrations.');
  } else {
    console.log(`Applied migrations: ${applied.join(', ')}`);
  }
} finally {
  db.close();
}

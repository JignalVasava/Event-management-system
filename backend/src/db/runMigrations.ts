import { openDatabase } from '../config/database';
import { loadEnv } from '../config/env';
import { runMigrations } from './migrate';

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

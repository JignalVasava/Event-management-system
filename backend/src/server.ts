import { createApp } from './app';
import { openDatabase } from './config/database';
import { loadEnv } from './config/env';
import { runMigrations } from './db/migrate';

const env = loadEnv();
const db = openDatabase(env.databasePath);
runMigrations(db);

const app = createApp({
  db,
  corsOrigin: env.corsOrigin,
});

const server = app.listen(env.port, () => {
  console.log(`SPARK API listening on port ${env.port} (${env.nodeEnv})`);
});

function shutdown(): void {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

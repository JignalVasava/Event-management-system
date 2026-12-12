const { createApp } = require('./app');
const { openDatabase } = require('./config/database');
const { loadEnv } = require('./config/env');
const { runMigrations } = require('./db/migrate');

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

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

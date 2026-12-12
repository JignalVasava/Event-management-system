import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const DEFAULT_MIGRATIONS_DIR = path.resolve(__dirname, 'migrations');

/**
 * Applies pending SQL migrations in filename order inside transactions.
 */
export function runMigrations(
  db: Database.Database,
  migrationsDir: string = DEFAULT_MIGRATIONS_DIR
): string[] {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const appliedStmt = db.prepare('SELECT version FROM schema_migrations');
  const appliedRows = appliedStmt.all() as Array<{ version: string }>;
  const applied = new Set(appliedRows.map((row) => row.version));

  const insertMigration = db.prepare(
    'INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)'
  );

  const newlyApplied: string[] = [];

  for (const file of files) {
    if (applied.has(file)) {
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    const applyOne = db.transaction(() => {
      db.exec(sql);
      insertMigration.run(file, new Date().toISOString());
    });

    applyOne();
    newlyApplied.push(file);
  }

  return newlyApplied;
}

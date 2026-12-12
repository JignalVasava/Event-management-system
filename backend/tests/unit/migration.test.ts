import { createTempTestDb, TempDatabaseHandle } from '../helpers/testDb';
import { runMigrations } from '../../src/db/migrate';

describe('Database migrations and constraints', () => {
  let handle: TempDatabaseHandle;

  beforeEach(() => {
    handle = createTempTestDb();
  });

  afterEach(() => {
    handle.cleanup();
  });

  it('enables SQLite foreign key enforcement', () => {
    const row = handle.db.pragma('foreign_keys', { simple: true }) as number;
    expect(row).toBe(1);
  });

  it('creates users, events, bookings tables and expected indexes idempotently', () => {
    const tables = handle.db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all() as Array<{ name: string }>;

    const tableNames = tables.map((t) => t.name);
    expect(tableNames).toEqual(
      expect.arrayContaining(['users', 'events', 'bookings', 'schema_migrations'])
    );

    const indexes = handle.db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'index'")
      .all() as Array<{ name: string }>;
    const indexNames = indexes.map((i) => i.name);

    expect(indexNames).toEqual(
      expect.arrayContaining([
        'idx_events_datetime',
        'idx_events_category',
        'idx_events_venue',
        'idx_bookings_user_id',
        'idx_bookings_event_id',
      ])
    );

    // Running migrations a second time should be a no-op
    expect(runMigrations(handle.db)).toEqual([]);
  });

  it('enforces CHECK constraints for negative ticket prices and available seats', () => {
    const now = new Date().toISOString();
    const insertEvent = handle.db.prepare(`
      INSERT INTO events (
        event_code, name, description, venue, category,
        event_datetime, ticket_price, seats_available, image_url, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    expect(() =>
      insertEvent.run(
        'EVT-NEG-PRICE',
        'Invalid Price',
        'desc',
        'Main Hall',
        'Concert',
        now,
        -100,
        10,
        '',
        now,
        now
      )
    ).toThrow();

    expect(() =>
      insertEvent.run(
        'EVT-NEG-SEATS',
        'Invalid Seats',
        'desc',
        'Main Hall',
        'Concert',
        now,
        1000,
        -1,
        '',
        now,
        now
      )
    ).toThrow();
  });
});

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, '../..');

export const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let defaultDb = null;

function resolveDatabasePath(dbPath) {
  if (!dbPath || dbPath === ':memory:') {
    return ':memory:';
  }
  return path.isAbsolute(dbPath) ? dbPath : path.resolve(BACKEND_ROOT, dbPath);
}

function ensureColumn(db, tableName, columnName, columnDefinition) {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
  const exists = columns.some((col) => col.name === columnName);
  if (!exists) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDefinition}`);
  }
}

/**
 * Opens a SQLite connection, enables foreign keys and WAL mode (for file-backed DBs),
 * and executes schema.sql idempotently.
 */
export function createDatabase(dbPath = env.dbPath) {
  const resolvedPath = resolveDatabasePath(dbPath);
  const isMemory = resolvedPath === ':memory:';

  if (!isMemory) {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new Database(resolvedPath);
  db.pragma('foreign_keys = ON');

  if (!isMemory) {
    db.pragma('journal_mode = WAL');
    db.pragma('synchronous = NORMAL');
  }

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);

  // Defensive column checks for existing local DB files
  ensureColumn(db, 'users', 'is_demo', 'INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1))');
  ensureColumn(db, 'incidents', 'is_demo', 'INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1))');
  ensureColumn(db, 'incidents', 'archived_at', 'TEXT');
  ensureColumn(db, 'incidents', 'is_simulated', 'INTEGER NOT NULL DEFAULT 0 CHECK (is_simulated IN (0, 1))');
  ensureColumn(db, 'incidents', 'm365_platform', 'TEXT');
  ensureColumn(db, 'incidents', 'scenario_ref', 'TEXT');

  db.exec('CREATE INDEX IF NOT EXISTS idx_incidents_m365_platform ON incidents(m365_platform)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_incidents_is_simulated ON incidents(is_simulated)');

  return db;
}

export function initDatabase(dbPath = env.dbPath) {
  if (defaultDb) {
    return defaultDb;
  }
  defaultDb = createDatabase(dbPath);
  return defaultDb;
}

export function getDb() {
  if (!defaultDb) {
    return initDatabase();
  }
  return defaultDb;
}

export function setDb(db) {
  defaultDb = db;
}

export function closeDb() {
  if (defaultDb) {
    defaultDb.close();
    defaultDb = null;
  }
}

/**
 * Reports live SQLite connection diagnostics for GET /api/health.
 */
export function getDatabaseStatus(dbOverride = null) {
  const db = dbOverride || defaultDb;
  if (!db) {
    return {
      status: 'not_initialized',
      phase: 4,
      engine: 'sqlite',
      schemaDefined: true,
    };
  }

  const versionRow = db.prepare('SELECT sqlite_version() AS version').get();
  const fkRow = db.pragma('foreign_keys', { simple: true });
  const journalMode = db.pragma('journal_mode', { simple: true });

  return {
    status: 'connected',
    phase: 4,
    engine: 'sqlite',
    sqliteVersion: versionRow?.version,
    foreignKeys: Boolean(fkRow),
    journalMode,
  };
}

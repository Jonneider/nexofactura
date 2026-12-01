import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { env } from '../env.js'

/** Raíz del paquete `server`, independiente del directorio desde el que se ejecute. */
const SERVER_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

export function databasePath(): string {
  const file = env.databaseFile
  return file === ':memory:' ? file : resolve(SERVER_ROOT, file)
}

const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tax_id TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  notes TEXT,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  unit TEXT NOT NULL DEFAULT 'unidad',
  unit_price INTEGER NOT NULL,
  tax_rate INTEGER NOT NULL DEFAULT 1600,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  number TEXT UNIQUE,
  client_id TEXT NOT NULL REFERENCES clients(id),
  status TEXT NOT NULL DEFAULT 'draft',
  issue_date TEXT NOT NULL,
  due_date TEXT,
  currency TEXT NOT NULL DEFAULT 'USD',
  notes TEXT,
  subtotal INTEGER NOT NULL DEFAULT 0,
  tax_total INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  issued_at TEXT,
  paid_at TEXT,
  voided_at TEXT
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES products(id),
  description TEXT NOT NULL,
  quantity REAL NOT NULL,
  unit_price INTEGER NOT NULL,
  tax_rate INTEGER NOT NULL,
  line_subtotal INTEGER NOT NULL,
  line_tax INTEGER NOT NULL,
  line_total INTEGER NOT NULL,
  position INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_issue_date ON invoices(issue_date);
CREATE INDEX IF NOT EXISTS idx_items_invoice ON invoice_items(invoice_id);
`

let instance: DatabaseSync | null = null

export function openDatabase(file: string): DatabaseSync {
  const target = file === ':memory:' ? file : resolve(SERVER_ROOT, file)
  if (target !== ':memory:') mkdirSync(dirname(target), { recursive: true })
  const database = new DatabaseSync(target)
  database.exec('PRAGMA journal_mode = WAL;')
  database.exec(SCHEMA)
  return database
}

export function setDatabase(database: DatabaseSync | null): void {
  instance = database
}

export function getDb(): DatabaseSync {
  if (!instance) instance = openDatabase(env.databaseFile)
  return instance
}

export function closeDatabase(): void {
  instance?.close()
  instance = null
}

/** Envuelve una operación en una transacción de escritura. */
export function transaction<T>(work: (db: DatabaseSync) => T): T {
  const db = getDb()
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = work(db)
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

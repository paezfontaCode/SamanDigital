// server/db.js — Conexión SQLite con better-sqlite3
import Database from 'better-sqlite3';
import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || join(__dirname, '..', 'data', 'samandigital.db');

let db;

export function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('busy_timeout = 5000');
    db.pragma('foreign_keys = ON');
    db.pragma('synchronous = NORMAL');
  }
  return db;
}

export function initDb() {
  const database = getDb();

  // Verificar si ya está inicializada (tabla configuracion existe)
  const tableExists = database.prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='configuracion'"
  ).get();

  if (!tableExists) {
    console.log('[DB] Inicializando base de datos...');
    const schema = readFileSync(join(__dirname, '..', 'schema.sql'), 'utf-8');
    database.exec(schema);
    console.log('[DB] Schema aplicado.');

    try {
      const seed = readFileSync(join(__dirname, '..', 'seed.sql'), 'utf-8');
      database.exec(seed);
      console.log('[DB] Seed aplicado.');
    } catch (e) {
      console.warn('[DB] Seed ya aplicado o error menor (puede ignorarse):', e.message);
    }
  }

  // Integrity check
  if (process.env.DB_INTEGRITY_CHECK_ON_BOOT !== 'false') {
    const result = database.pragma('integrity_check');
    if (result[0].integrity_check !== 'ok') {
      console.error('[FATAL] integrity_check falló:', result);
      throw new Error('DB corrupta');
    }
    console.log('[DB] integrity_check OK');
  }

  return database;
}

import 'dotenv/config';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { databaseUrl } from './database-url.js';

const url = databaseUrl();
if (!url.startsWith('file:')) throw new Error('Для локального запуска требуется SQLite DATABASE_URL.');
const filename = url.slice('file:'.length);
const db = new Database(filename);
db.pragma('foreign_keys = ON');
try {
  db.exec('CREATE TABLE IF NOT EXISTS "_emal_migrations" ("name" TEXT PRIMARY KEY NOT NULL, "appliedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)');
  const migrationRoot = resolve('prisma/migrations');
  const migrations = (await readdir(migrationRoot, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  const applied = db.prepare('SELECT "name" FROM "_emal_migrations"').all() as Array<{ name: string }>;
  const known = new Set(applied.map((row) => row.name));
  const mark = db.prepare('INSERT INTO "_emal_migrations" ("name") VALUES (?)');
  for (const name of migrations) {
    if (known.has(name)) continue;
    const sql = await readFile(resolve(migrationRoot, name, 'migration.sql'), 'utf8');
    db.exec('BEGIN');
    try { db.exec(sql); mark.run(name); db.exec('COMMIT'); }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  console.log('Локальная база подготовлена.');
} finally { db.close(); }

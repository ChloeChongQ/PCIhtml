import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sqlite3 from 'sqlite3';

const databasePath = fileURLToPath(new URL('./db/sqlite.db', import.meta.url));
mkdirSync(path.dirname(databasePath), { recursive: true });

const db = new sqlite3.Database(
  databasePath,
  sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
  (error) => {
    if (error) {
      console.error('Failed to open SQLite database:', error.message);
      return;
    }

    console.log('SQLite database opened successfully:', databasePath);
  },
);

export default db;

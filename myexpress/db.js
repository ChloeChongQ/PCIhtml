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
    db.run(
      `CREATE TABLE IF NOT EXISTS personalized_pci (
        date TEXT,
        product_category TEXT,
        product_name TEXT,
        product_price REAL
      )`,
      (tableError) => {
        if (tableError) {
          console.error('Failed to ensure personalized_pci table:', tableError.message);
          return;
        }

        console.log('personalized_pci table is ready.');
      },
    );
  },
);

export default db;

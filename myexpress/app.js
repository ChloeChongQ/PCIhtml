import express from 'express';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import sqlite3 from 'sqlite3';

import indexRouter from './routes/index.js';
import usersRouter from './routes/users.js';

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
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

        const records = [
          ['2026-01', '手搖飲', '珍珠奶茶', 60],
          ['2026-02', '手搖飲', '奶茶', 50],
          ['2026-01', '外食', '便當', 80],
        ];
        const insertIfMissing = `INSERT INTO personalized_pci (
          date, product_category, product_name, product_price
        )
        SELECT ?, ?, ?, ?
        WHERE NOT EXISTS (
          SELECT 1 FROM personalized_pci
          WHERE date = ? AND product_category = ?
            AND product_name = ? AND product_price = ?
        )`;

        db.serialize(() => {
          for (const record of records) {
            db.run(insertIfMissing, [...record, ...record], (insertError) => {
              if (insertError) {
                console.error('Failed to insert personalized PCI record:', insertError.message);
              }
            });
          }

          db.all(
            `SELECT date, product_category, product_name, product_price
             FROM personalized_pci`,
            (queryError, rows) => {
              if (queryError) {
                console.error('Failed to query personalized_pci:', queryError.message);
                return;
              }

              console.table(rows);
            },
          );
        });
      },
    );
  },
);

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);
app.use('/users', usersRouter);

app.get('/api/quotes', (req, res) => {
  db.all('SELECT * FROM personalized_pci', (err, rows) => {
    if (err) {
      console.error(err.message);
    }
    res.json(rows);
  });
});

export default app;

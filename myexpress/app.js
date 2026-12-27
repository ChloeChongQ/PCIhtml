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

app.post('/api/insert', (req, res) => {
  const body = req.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).type('text/plain').send('請提供有效的資料。');
  }

  const { date, product_category, product_name, product_price } = body;
  if (
    typeof date !== 'string' || date.trim() === ''
    || typeof product_category !== 'string' || product_category.trim() === ''
    || typeof product_name !== 'string' || product_name.trim() === ''
  ) {
    return res.status(400).type('text/plain').send('date、product_category、product_name、product_price 都必須填寫。');
  }

  const price = typeof product_price === 'number'
    ? product_price
    : typeof product_price === 'string' && product_price.trim() !== ''
      ? Number(product_price)
      : Number.NaN;
  if (!Number.isFinite(price)) {
    return res.status(400).type('text/plain').send('product_price 必須是有效數字。');
  }

  db.run(
    `INSERT INTO personalized_pci (
      date, product_category, product_name, product_price
    ) VALUES (?, ?, ?, ?)`,
    [date.trim(), product_category.trim(), product_name.trim(), price],
    (error) => {
      if (error) {
        console.error('Failed to insert personalized_pci record:', error.message);
        return res.status(500).type('text/plain').send('新增資料失敗。');
      }

      return res.type('text/plain').send('新增資料成功。');
    },
  );
});

app.get('/api', (req, res) => {
  const filters = req.query;
  if (filters === null || typeof filters !== 'object' || Array.isArray(filters)) {
    return res.status(400).json({ error: 'Query parameters must be valid.' });
  }

  const conditions = [];
  const parameters = [];

  if (filters.date !== undefined) {
    if (typeof filters.date !== 'string') {
      return res.status(400).json({ error: 'date must be a year (YYYY) or year-month (YYYY-MM).' });
    }

    const date = filters.date.trim();
    const dateMatch = /^(\d{4})(?:-(\d{2}))?$/.exec(date);
    if (!dateMatch || (dateMatch[2] && (+dateMatch[2] < 1 || +dateMatch[2] > 12))) {
      return res.status(400).json({ error: 'date must be a year (YYYY) or year-month (YYYY-MM).' });
    }

    const dateLength = dateMatch[2] ? 7 : 4;
    conditions.push(`substr(date, 1, ${dateLength}) = ?`);
    parameters.push(date.slice(0, dateLength));
  }

  for (const [field, column] of [
    ['product_category', 'product_category'],
    ['product_name', 'product_name'],
  ]) {
    const value = filters[field];
    if (value !== undefined) {
      if (typeof value !== 'string' || value.trim() === '') {
        return res.status(400).json({ error: `${field} must be a non-empty string.` });
      }

      conditions.push(`${column} = ?`);
      parameters.push(value.trim());
    }
  }

  if (conditions.length === 0) {
    return res.status(400).json({
      error: 'Provide at least one of date, product_category, or product_name.',
    });
  }

  db.all(
    `SELECT date, product_category, product_name, product_price
     FROM personalized_pci
     WHERE ${conditions.join(' AND ')}
     ORDER BY date, product_category, product_name`,
    parameters,
    (error, rows) => {
      if (error) {
        console.error('Failed to query personalized_pci:', error.message);
        return res.status(500).json({ error: 'Failed to query personalized_pci.' });
      }

      return res.json(rows);
    },
  );
});

app.get('/api/quotes', (req, res) => {
  db.all('SELECT * FROM personalized_pci', (err, rows) => {
    if (err) {
      console.error(err.message);
    }
    res.json(rows);
  });
});

export default app;

import express from 'express';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import sqlite3 from 'sqlite3';
import cors from 'cors';

import indexRouter from './routes/index.js';
import usersRouter from './routes/users.js';

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const databasePath = fileURLToPath(new URL('./db/sqlite.db', import.meta.url));

mkdirSync(path.dirname(databasePath), { recursive: true });

const defaultRecords = [
  ['2016-01', '茶葉蛋', '7-11 茶葉蛋', 10],
  ['2016-03', '義大利麵', '7-11 奶油青醬雞肉義大利麵', 65],
  ['2016-03', '義大利麵', '7-11 蕃茄燻腸義大利麵', 75],
  ['2016-11', '飯糰', '7-11 中式傳統古早味飯糰', 42],
  ['2017-03', '三明治', '7-11 六小福三明治', 45],
  ['2017-04', '三明治', '7-11 肉鬆蛋三明治', 35],
  ['2017-05', '御飯糰', '7-11 海南雞飯糰', 30],
  ['2017-05', '微波飯食', '7-11 奮起湖鐵路便當', 65],
  ['2017-05', '微波飯食', '7-11 港式油雞便當', 65],
  ['2017-05', '微波飯食', '7-11 經典奮起湖便當', 75],
  ['2017-06', '三明治', '7-11 雙腿排烤雞三明治', 42],
  ['2017-11', '三明治', '7-11 雙倍起司三重奏三明治', 39],
  ['2018-01', '微波飯食', '7-11 奮起湖便當', 75],
  ['2018-04', '三明治', '7-11 紐澳良風味鮮蔬烤雞三明治', 49],
  ['2018-04', '三明治', '7-11 起士火腿蛋三明治', 29],
  ['2018-05', '御飯糰', '全家 肉鬆飯糰', 25],
  ['2018-05', '御飯糰', '全家 鮪魚飯糰', 27],
  ['2018-07', '冰淇淋', '全家 蜂蜜霜淇淋', 35],
  ['2019-02', '咖啡', "全家 Let's Café 大杯冰拿鐵", 55],
  ['2019-03', '冰淇淋', '全家 果汁牛乳霜淇淋', 39],
  ['2019-03', '義大利麵', '7-11 青醬蛤蠣義大利麵', 79],
  ['2019-10', '咖啡', '7-11 CITY CAFE 大杯拿鐵', 55],
  ['2019-10', '咖啡', '7-11 CITY CAFE 大杯美式', 45],
  ['2020-07', '御飯糰', '7-11 新極上飯糰-鹽烤松阪豬', 42],
  ['2020-08', '冰淇淋', '全家 厚豆乳霜淇淋', 35],
  ['2020-08', '微波飯食', '7-11 經典奮起湖便當', 75],
  ['2021-03', '冰淇淋', '全家 起司塔霜淇淋', 35],
  ['2021-03', '義大利麵', '全家 粉紅醬雞排義大利麵', 89],
  ['2021-04', '義大利麵', '7-11 帕瑪森烤雞生義大利麵', 85],
  ['2021-04', '義大利麵', '7-11 明太子海鮮冷義大利麵', 79],
  ['2022-03', '義大利麵', '7-11 義式蕃茄肉醬義大利麵', 79],
  ['2022-08', '御飯糰', '7-11 蔥油雞汁拌飯飯糰', 23],
  ['2022-10', '冰淇淋', '全家 Fami!ce 霜淇淋', 49],
  ['2022-12', '茶葉蛋', '全家 茶葉蛋', 13],
  ['2023-07', '微波飯食', '7-11 復刻版國民便當', 59],
  ['2023-10', '三明治', '7-11 起司三重奏三明治', 39],
  ['2023-12', '義大利麵', '7-11 明太子義大利麵', 89],
  ['2024-04', '冰淇淋', '全家 Fami!ce 台灣藍莓霜淇淋', 49],
  ['2024-07', '義大利麵', '7-11 羅勒嫩雞冷義大利麵', 89],
  ['2025-01', '冰淇淋', '全家 Fami!ce 霜淇淋', 49],
  ['2025-07', '義大利麵', '全家 狠飽-拿坡里義大利麵', 99],
  ['2026-01', '茶葉蛋', '7-11 茶葉蛋', 10],
  ['2026-08', '咖啡', "全家 Let's Café 大杯經典拿鐵", 55],
  ['2026-08', '咖啡', "全家 Let's Café 大杯經典美式", 45],
  ['2026-08', '義大利麵', '7-11 韓國 CU 微波義大利麵', 119],
  ['2026-11', '冰淇淋', '7-11 雪淋霜', 49],
  ['2026-11', '微波飯食', '7-11 豪華奮起湖特製便當', 129],
  ['2026-12', '冰淇淋', '全家 Fami!ce 咖啡牛乳霜淇淋', 49],
  ['2026-12', '咖啡', '7-11 CITY CAFE 大杯拿鐵', 55],
  ['2026-12', '咖啡', '7-11 CITY CAFE 大杯美式', 45],
];

const db = new sqlite3.Database(
  databasePath,
  sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
  (error) => {
    if (error) {
      console.error('Failed to open SQLite database:', error.message);
      return;
    }

    console.log('SQLite database opened successfully:', databasePath);
    initializeDatabase();
  },
);

function runDatabase(sql, parameters = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, parameters, function (error) {
      if (error) {
        reject(error);
        return;
      }

      resolve(this);
    });
  });
}

function getDatabaseRow(sql, parameters = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, parameters, (error, row) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(row);
    });
  });
}

function getDatabaseRows(sql, parameters = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, parameters, (error, rows) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(rows);
    });
  });
}

async function initializeDatabase() {
  try {
    await runDatabase(
      `CREATE TABLE IF NOT EXISTS personalized_pci (
        date TEXT,
        product_category TEXT,
        product_name TEXT,
        product_price REAL
      )`,
    );

    const { user_version: dataVersion } = await getDatabaseRow('PRAGMA user_version');
    if (dataVersion < 1) {
      await runDatabase('BEGIN TRANSACTION');
      try {
        await runDatabase('DELETE FROM personalized_pci');
        for (const record of defaultRecords) {
          await runDatabase(
            `INSERT INTO personalized_pci (
              date, product_category, product_name, product_price
            ) VALUES (?, ?, ?, ?)`,
            record,
          );
        }
        await runDatabase('PRAGMA user_version = 1');
        await runDatabase('COMMIT');
      } catch (error) {
        try {
          await runDatabase('ROLLBACK');
        } catch (rollbackError) {
          console.error('Failed to roll back personalized_pci migration:', rollbackError.message);
        }
        throw error;
      }
    }

    const rows = await getDatabaseRows(
      `SELECT date, product_category, product_name, product_price
       FROM personalized_pci
       ORDER BY date, product_category, product_name`,
    );
    console.table(rows);
  } catch (error) {
    console.error('Failed to initialize personalized_pci:', error.message);
  }
}

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', cors({
  origin: /^http:\/\/(?:localhost|127\.0\.0\.1):55\d{2}$/,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));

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
    || product_price === undefined || product_price === null
    || (typeof product_price === 'string' && product_price.trim() === '')
  ) {
    return res.status(400).type('text/plain').send('date、product_category、product_name、product_price 都必須填寫。');
  }

  const price = typeof product_price === 'number'
    ? product_price
    : typeof product_price === 'string' && product_price.trim() !== ''
      ? Number(product_price)
      : Number.NaN;
  if (!Number.isInteger(price) || price < 1 || price > 10000) {
    return res.status(400).type('text/plain').send('商品價格必須是 1 到 10000 的整數。');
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

  if (filters.product_price !== undefined) {
    if (typeof filters.product_price !== 'string' || filters.product_price.trim() === '') {
      return res.status(400).json({ error: 'product_price must be an integer between 1 and 10000.' });
    }

    const price = Number(filters.product_price);
    if (!Number.isInteger(price) || price < 1 || price > 10000) {
      return res.status(400).json({ error: 'product_price must be an integer between 1 and 10000.' });
    }

    conditions.push('product_price = ?');
    parameters.push(price);
  }

  let minimumPrice;
  let maximumPrice;
  for (const [field, operator] of [
    ['product_price_min', '>='],
    ['product_price_max', '<='],
  ]) {
    const value = filters[field];
    if (value !== undefined) {
      if (typeof value !== 'string' || value.trim() === '') {
        return res.status(400).json({ error: `${field} must be an integer between 1 and 10000.` });
      }

      const price = Number(value);
      if (!Number.isInteger(price) || price < 1 || price > 10000) {
        return res.status(400).json({ error: `${field} must be an integer between 1 and 10000.` });
      }

      conditions.push(`product_price ${operator} ?`);
      parameters.push(price);
      if (field === 'product_price_min') {
        minimumPrice = price;
      } else {
        maximumPrice = price;
      }
    }
  }

  if (minimumPrice !== undefined && maximumPrice !== undefined && minimumPrice > maximumPrice) {
    return res.status(400).json({ error: 'product_price_min must not exceed product_price_max.' });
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

      if (field === 'product_name') {
        conditions.push('instr(lower(product_name), lower(?)) > 0');
      } else {
        conditions.push(`${column} = ?`);
      }
      parameters.push(value.trim());
    }
  }

  if (conditions.length === 0) {
    return res.status(400).json({
      error: 'Provide at least one of date, product_price, product_price_min, product_price_max, product_category, or product_name.',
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
  db.all(
    `SELECT date, product_category, product_name, product_price
     FROM personalized_pci
     ORDER BY date, product_category, product_name`,
    (error, rows) => {
      if (error) {
        console.error('Failed to query personalized_pci:', error.message);
        return res.status(500).json({ error: 'Failed to query personalized_pci.' });
      }

      return res.json(rows);
    }
  );
});
export default app;

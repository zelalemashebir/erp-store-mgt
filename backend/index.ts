/// <reference types="node" />
import express, { Request } from 'express';
import cors from 'cors';
import path from 'path';
import sqlite3 from 'sqlite3';
import fs from 'fs';

sqlite3.verbose();

const app = express();
app.use(cors());
app.use(express.json());

// DB file inside backend/data
const dbDir = path.join(__dirname, 'data');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
const dbPath = path.join(dbDir, 'db.sqlite');
const db = new sqlite3.Database(dbPath);


function runAsync(sql: string, params: any[] = []) {
  return new Promise<any>((resolve, reject) => {
    db.run(sql, params, function (this: any, err: any) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function getAsync<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  return new Promise<T | null>((resolve, reject) => {
    db.get(sql, params, (err: Error | null, row: any) => (err ? reject(err) : resolve((row as T) ?? null)));
  });
}

function allAsync<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  return new Promise<T[]>((resolve, reject) => {
    db.all(sql, params, (err: Error | null, rows: any[]) => (err ? reject(err) : resolve(rows as T[])));
  });
}

// Initialize tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS requisitions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_name TEXT,
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'pending'
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS requisition_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    requisition_id INTEGER,
    product_name TEXT,
    quantity INTEGER,
    FOREIGN KEY (requisition_id) REFERENCES requisitions(id) ON DELETE CASCADE
  )`);
});

// Ensure `status` column exists (for older DBs)
db.all('PRAGMA table_info(requisitions)', (err: Error | null, cols: any[]) => {
  if (err) return console.error('PRAGMA check failed', err);
  const hasStatus = cols && cols.some(c => c.name === 'status');
  if (!hasStatus) {
    db.run("ALTER TABLE requisitions ADD COLUMN status TEXT DEFAULT 'pending'", (err2: Error | null) => {
      if (err2) console.error('Failed to add status column', err2);
      else console.log('Added status column to requisitions');
    });
  }
});

app.post('/api/requisition', async (req: Request, res: any) => {
  const { employee_name = null, reason = '', items = [] } = (req as any).body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Items array is required' });
  }

  try {
    await runAsync('BEGIN TRANSACTION');
    const header = await runAsync('INSERT INTO requisitions (employee_name, reason) VALUES (?, ?)', [employee_name, reason]);
    const requisitionId = (header as any).lastID;

    for (const item of items) {
      await runAsync('INSERT INTO requisition_items (requisition_id, product_name, quantity) VALUES (?, ?, ?)', [requisitionId, item.itemName, item.quantity]);
    }

    await runAsync('COMMIT');
    res.status(201).json({ message: 'Requisition submitted successfully', id: requisitionId });
  } catch (err) {
    await runAsync('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(500).json({ error: 'Failed to submit requisition' });
  }
});

// Approve a requisition
app.post('/api/requisition/:id/approve', async (req: Request, res: any) => {
  const id = (req as any).params.id;
  try {
    await runAsync('UPDATE requisitions SET status = ? WHERE id = ?', ['approved', id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to approve requisition' });
  }
});

// Reject a requisition
app.post('/api/requisition/:id/reject', async (req: Request, res: any) => {
  const id = (req as any).params.id;
  try {
    await runAsync('UPDATE requisitions SET status = ? WHERE id = ?', ['rejected', id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reject requisition' });
  }
});

// Simple endpoint to list requisitions with their items
app.get('/api/requisitions', async (req: Request, res: any) => {
  try {
    const rows = await allAsync<any>('SELECT * FROM requisitions ORDER BY created_at DESC');
    const results: any[] = [];
    for (const r of rows) {
      const items = await allAsync<any>('SELECT product_name as itemName, quantity FROM requisition_items WHERE requisition_id = ?', [r.id]);
      results.push({ ...r, items });
    }
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch requisitions' });
  }
});

// Root route - helpful message for browser visits
app.get('/', (req: any, res: any) => {
  const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
  res.send(`
    <html>
      <head><title>Backend API</title></head>
      <body style="font-family: Arial, sans-serif; padding: 2rem;">
        <h1>Backend API is running</h1>
        <p>Available endpoints:</p>
        <ul>
          <li><a href="/api/requisitions">GET /api/requisitions</a></li>
          <li>POST /api/requisition (JSON body — use the frontend form)</li>
        </ul>
        <p>Backend port: ${PORT}</p>
      </body>
    </html>
  `);
});

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));

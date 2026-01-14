"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
/// <reference types="node" />
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const sqlite3_1 = __importDefault(require("sqlite3"));
const fs_1 = __importDefault(require("fs"));
sqlite3_1.default.verbose();
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// DB file inside backend/data
const dbDir = path_1.default.join(__dirname, 'data');
if (!fs_1.default.existsSync(dbDir))
    fs_1.default.mkdirSync(dbDir, { recursive: true });
const dbPath = path_1.default.join(dbDir, 'db.sqlite');
const db = new sqlite3_1.default.Database(dbPath);
function runAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err)
                reject(err);
            else
                resolve(this);
        });
    });
}
function getAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row ?? null)));
    });
}
function allAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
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
db.all('PRAGMA table_info(requisitions)', (err, cols) => {
    if (err)
        return console.error('PRAGMA check failed', err);
    const hasStatus = cols && cols.some(c => c.name === 'status');
    if (!hasStatus) {
        db.run("ALTER TABLE requisitions ADD COLUMN status TEXT DEFAULT 'pending'", (err2) => {
            if (err2)
                console.error('Failed to add status column', err2);
            else
                console.log('Added status column to requisitions');
        });
    }
});
app.post('/api/requisition', async (req, res) => {
    const { employee_name = null, reason = '', items = [] } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Items array is required' });
    }
    try {
        await runAsync('BEGIN TRANSACTION');
        const header = await runAsync('INSERT INTO requisitions (employee_name, reason) VALUES (?, ?)', [employee_name, reason]);
        const requisitionId = header.lastID;
        for (const item of items) {
            await runAsync('INSERT INTO requisition_items (requisition_id, product_name, quantity) VALUES (?, ?, ?)', [requisitionId, item.itemName, item.quantity]);
        }
        await runAsync('COMMIT');
        res.status(201).json({ message: 'Requisition submitted successfully', id: requisitionId });
    }
    catch (err) {
        await runAsync('ROLLBACK').catch(() => { });
        console.error(err);
        res.status(500).json({ error: 'Failed to submit requisition' });
    }
});
// Approve a requisition
app.post('/api/requisition/:id/approve', async (req, res) => {
    const id = req.params.id;
    try {
        await runAsync('UPDATE requisitions SET status = ? WHERE id = ?', ['approved', id]);
        res.json({ ok: true });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to approve requisition' });
    }
});
// Reject a requisition
app.post('/api/requisition/:id/reject', async (req, res) => {
    const id = req.params.id;
    try {
        await runAsync('UPDATE requisitions SET status = ? WHERE id = ?', ['rejected', id]);
        res.json({ ok: true });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to reject requisition' });
    }
});
// Simple endpoint to list requisitions with their items
app.get('/api/requisitions', async (req, res) => {
    try {
        const rows = await allAsync('SELECT * FROM requisitions ORDER BY created_at DESC');
        const results = [];
        for (const r of rows) {
            const items = await allAsync('SELECT product_name as itemName, quantity FROM requisition_items WHERE requisition_id = ?', [r.id]);
            results.push({ ...r, items });
        }
        res.json(results);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch requisitions' });
    }
});
// Root route - helpful message for browser visits
app.get('/', (req, res) => {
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

import express from 'express';
import path from 'path';
import sqlite3 from 'sqlite3';

sqlite3.verbose();
const app = express();
const dbPath = path.join(__dirname, 'data', 'db.sqlite');
const db = new sqlite3.Database(dbPath);

app.get('/', (req: any, res: any) => {
  db.all('SELECT * FROM requisitions ORDER BY created_at DESC', (err: Error | null, rows: any[]) => {
    if (err) return res.status(500).send('DB error');
    let html = `
      <html>
        <head><title>Admin - Requisitions</title></head>
        <body style="font-family: Arial; padding: 20px;">
          <h1>Requisitions (Admin)</h1>
          <p>Server is reading from ${dbPath}</p>
          <p><a href="http://localhost:5173/form" target="_blank">Open Form Page</a> | <a href="http://localhost:5173/requisitions" target="_blank">Open Requested Data Page</a></p>
          <table border="1" cellpadding="6" cellspacing="0">
            <thead>
              <tr><th>ID</th><th>Employee</th><th>Reason</th><th>Status</th><th>Created</th><th>Items</th><th>Actions</th></tr>
            </thead>
            <tbody>
    `;

    const tasks = rows.map((r: any) => new Promise<void>((resolve) => {
      db.all('SELECT product_name, quantity FROM requisition_items WHERE requisition_id = ?', [r.id], (e: Error | null, items: any[]) => {
        const itemsHtml = (items || []).map(it => `${it.product_name} (${it.quantity})`).join('<br/>');
        const status = r.status || 'pending';
        const actions = status === 'pending'
          ? `<button onclick="actionRequisition(${r.id}, 'approve')">Approve</button> <button onclick="actionRequisition(${r.id}, 'reject')">Reject</button>`
          : '';
        html += `<tr><td>${r.id}</td><td>${r.employee_name || ''}</td><td>${r.reason}</td><td>${status}</td><td>${r.created_at}</td><td>${itemsHtml}</td><td>${actions}</td></tr>`;
        resolve();
      });
    }));

    Promise.all(tasks).then(() => {
      html += `</tbody></table><p><a href="/">Refresh</a></p>
        <script>
          async function actionRequisition(id, action) {
            try {
              const res = await fetch('http://localhost:4000/api/requisition/' + id + '/' + action, { method: 'POST' });
              if (!res.ok) throw new Error('Action failed');
              window.location.reload();
            } catch (err) {
              alert('Action failed: ' + (err.message || 'error'));
            }
          }
        </script>
      </body></html>`;
      res.send(html);
    });
  });
});

const PORT = process.env.ADMIN_PORT ? Number(process.env.ADMIN_PORT) : 5000;
app.listen(PORT, () => console.log(`Admin UI running on port ${PORT}`));

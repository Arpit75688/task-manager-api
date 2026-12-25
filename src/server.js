const express = require('express');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const app = express();
app.use(express.json());

// SQLite file database hai; SQL queries MySQL jaisi hi hain (CREATE/INSERT/SELECT/UPDATE/DELETE).
const db = new DatabaseSync(process.env.DB_FILE || path.join(__dirname, '..', 'tasks.db'));
db.exec(`CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in-progress','done')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high')),
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`);

const STATUSES = ['pending', 'in-progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

function validateTask(body, partial = false) {
  const value = {};
  if (!partial || body.title !== undefined) {
    value.title = String(body.title || '').trim();
    if (!value.title) return { error: 'Title is required' };
    if (value.title.length > 120) return { error: 'Title must be 120 characters or less' };
  }
  if (body.description !== undefined) value.description = String(body.description).trim();
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) return { error: `Status must be one of: ${STATUSES.join(', ')}` };
    value.status = body.status;
  }
  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) return { error: `Priority must be one of: ${PRIORITIES.join(', ')}` };
    value.priority = body.priority;
  }
  if (body.due_date !== undefined && body.due_date !== null && body.due_date !== '') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.due_date)) return { error: 'due_date must be YYYY-MM-DD' };
    value.due_date = body.due_date;
  } else if (body.due_date !== undefined) value.due_date = null;
  return { value };
}

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'task-manager-api' }));

app.get('/api/tasks', (req, res) => {
  const { status, priority, search } = req.query;
  if (status && !STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status filter' });
  if (priority && !PRIORITIES.includes(priority)) return res.status(400).json({ error: 'Invalid priority filter' });
  let sql = 'SELECT * FROM tasks WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (priority) { sql += ' AND priority = ?'; params.push(priority); }
  if (search) { sql += ' AND title LIKE ?'; params.push(`%${search}%`); }
  sql += ' ORDER BY id DESC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/tasks/:id', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

app.post('/api/tasks', (req, res) => {
  const { error, value } = validateTask(req.body || {});
  if (error) return res.status(400).json({ error });
  const result = db.prepare(
    'INSERT INTO tasks (title, description, status, priority, due_date) VALUES (?, ?, ?, ?, ?)'
  ).run(value.title, value.description || '', value.status || 'pending', value.priority || 'medium', value.due_date || null);
  res.status(201).json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid));
});

app.put('/api/tasks/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Task not found' });
  const { error, value } = validateTask(req.body || {}, true);
  if (error) return res.status(400).json({ error });
  const merged = { ...existing, ...value };
  db.prepare(`UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?, due_date = ?,
    updated_at = datetime('now') WHERE id = ?`)
    .run(merged.title, merged.description, merged.status, merged.priority, merged.due_date, req.params.id);
  res.json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id));
});

app.delete('/api/tasks/:id', (req, res) => {
  const result = db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Task not found' });
  res.status(204).send();
});

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  console.error(err); res.status(500).json({ error: 'Server error' });
});

function start(port = process.env.PORT || 4100) {
  return app.listen(port, () => console.log(`Task Manager API: http://127.0.0.1:${port}`));
}
if (require.main === module) start();
module.exports = { app, start, db };

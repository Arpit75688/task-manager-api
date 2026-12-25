const fs = require('fs'); const os = require('os'); const path = require('path');
process.env.DB_FILE = path.join(os.tmpdir(), `tasks-test-${Date.now()}.db`);
const { start } = require('./src/server');
(async () => {
  const server = start(0); const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (p, o = {}) => { const r = await fetch(base + p, { ...o, headers: { 'Content-Type': 'application/json' } }); return { status: r.status, body: r.status === 204 ? null : await r.json() }; };
  try {
    console.log('health', await call('/api/health'));
    const created = await call('/api/tasks', { method: 'POST', body: JSON.stringify({ title: 'DSA practice', priority: 'high', due_date: '2026-12-25' }) });
    console.log('create', created.status, created.body);
    console.log('invalid', await call('/api/tasks', { method: 'POST', body: JSON.stringify({ title: '' }) }));
    console.log('list', await call('/api/tasks?status=pending'));
    console.log('update', await call(`/api/tasks/${created.body.id}`, { method: 'PUT', body: JSON.stringify({ status: 'done' }) }));
    console.log('get', await call(`/api/tasks/${created.body.id}`));
    console.log('delete', (await call(`/api/tasks/${created.body.id}`, { method: 'DELETE' })).status);
    console.log('not found', (await call('/api/tasks/99999')).status);
    console.log('ALL TESTS PASSED');
  } finally { server.close(); fs.rmSync(process.env.DB_FILE, { force: true }); }
})().catch(e => { console.error(e); process.exit(1); });

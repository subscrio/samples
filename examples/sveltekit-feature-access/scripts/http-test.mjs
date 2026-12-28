import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { tokenFor } from './token.mjs';

const port = await new Promise((resolve, reject) => {
  const s = createServer(); s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
});
const secret = 'test-only-secret-at-least-32-characters-long';
const base = 'http://127.0.0.1:' + port;
const child = spawn(process.execPath, ['node_modules/vite/bin/vite.js','dev','--host','127.0.0.1','--port',String(port),'--strictPort'], {
  env: { ...process.env, FEATURE_READER: process.env.TEST_DATABASE === '1' ? 'database' : 'fixture', DEMO_SESSION_SECRET: secret }, stdio: ['ignore','pipe','pipe']
});
let log = ''; child.stdout.on('data', c => log += c); child.stderr.on('data', c => log += c);
const cookie = user => 'demo_session=' + tokenFor(user, secret);
const get = (path, user) => fetch(base + path, { headers: user ? { cookie: cookie(user) } : {} });
const save = (user, name) => fetch(base + '/?/save', {
  method: 'POST', headers: { cookie: cookie(user), origin: base, 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ name })
});
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    try { await fetch(base); ready = true; break; } catch { await new Promise(r => setTimeout(r, 200)); }
  }
  if (!ready) throw new Error('Vite did not start: ' + log);
  assert.equal((await get('/api/export')).status, 401);
  const forged = await fetch(base + '/api/export', { headers: { cookie: 'demo_session=bad.signature' } });
  assert.equal(forged.status, 401);
  assert.equal((await get('/api/export', 'starter')).status, 403);
  assert.deepEqual(await (await get('/api/export', 'team')).json(), { customer: process.env.TEST_DATABASE === '1' ? process.env.SAMPLE_KEY_PREFIX + '-team' : 'team', format: 'csv' });
  assert.equal((await get('/api/export', 'pilot')).status, 200);
  if (process.env.TEST_DATABASE !== '1') assert.equal((await get('/api/export', 'broken')).status, 500);
  assert.match(await (await get('/', 'pilot')).text(), /0 of 2 report slots used/);
  assert.equal((await save('pilot', 'First')).status, 200);
  assert.equal((await save('pilot', 'Second')).status, 200);
  assert.equal((await save('pilot', 'Third')).status, 403);
  assert.equal((await save('pilot', '')).status, 400);
  console.log('PASS: SvelteKit HTTP authentication, export, override and report limits (' + (process.env.TEST_DATABASE === '1' ? 'database' : 'fixture') + ')');
} finally { child.kill(); }

import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { createApp } from '../src/app.js';
import { resetDb } from './helpers.js';

let server;
let base;

before(async () => {
  await runMigrations();
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise((r) => server.close(r));
  await closePool();
});
beforeEach(async () => {
  await resetDb();
});

// F1: o ambiente sobe e a autenticacao funciona.
test('GET /health responde ok', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test('cadastro de participante autentica e cria sessao', async () => {
  const res = await fetch(`${base}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ name: 'Ana', email: `ana${Date.now()}@test.dev`, password: 'senha123' }),
    redirect: 'manual',
  });
  assert.equal(res.status, 302);
  assert.ok(res.headers.get('set-cookie'));
});

test('area de organizador sem sessao redireciona ao login', async () => {
  const res = await fetch(`${base}/organizer`, { redirect: 'manual' });
  assert.equal(res.status, 302);
  assert.match(res.headers.get('location'), /\/login$/);
});

import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { createApp } from '../src/app.js';
import { cancelEvent, createEvent } from '../src/events/service.js';
import { resetDb, makeOrganizer, makePublishedEvent, futureDate } from './helpers.js';

process.env.PARTNER_API_KEY = process.env.PARTNER_API_KEY || 'partner-key-dev-123';
const KEY = process.env.PARTNER_API_KEY;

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

function api(path, { method = 'GET', key = KEY, body } = {}) {
  const headers = {};
  if (key) headers['X-Api-Key'] = key;
  if (body) headers['Content-Type'] = 'application/json';
  return fetch(`${base}/api/partner${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
}

test('sem chave ou com chave errada: 401 unauthorized nas tres rotas', async () => {
  for (const req of [
    api('/events', { key: null }),
    api('/events/x/purchases', { method: 'POST', key: 'wrong', body: { buyerEmail: 'a@b.com', cardNumber: '4000000000000001' } }),
    api('/tickets/x', { key: null }),
  ]) {
    const res = await req;
    assert.equal(res.status, 401);
    assert.deepEqual(await res.json(), { error: 'unauthorized' });
  }
});

test('GET /events lista apenas publicados com availableSeats', async () => {
  const org = await makeOrganizer('a');
  await createEvent(org, { name: 'Rascunho', startsAt: futureDate(), location: 'Bar', capacity: 5, price: '50.00' });
  const pub = await makePublishedEvent(org, { capacity: 2, priceCents: 10000 });

  const res = await api('/events');
  assert.equal(res.status, 200);
  const list = await res.json();
  assert.equal(list.length, 1);
  assert.equal(list[0].id, pub.id);
  assert.equal(list[0].availableSeats, 2);
  assert.equal(list[0].priceCents, 10000);
});

test('POST purchase: 202 pending', async () => {
  const org = await makeOrganizer('a');
  const event = await makePublishedEvent(org, { capacity: 2 });
  const res = await api(`/events/${event.id}/purchases`, { method: 'POST', body: { buyerEmail: 'a@b.com', cardNumber: '4000000000000001' } });
  assert.equal(res.status, 202);
  const body = await res.json();
  assert.equal(body.status, 'pending');
  assert.ok(body.ticketId);
  assert.ok(body.code);
});

test('ordem dos erros: 422 corpo invalido antes de 404 evento', async () => {
  const org = await makeOrganizer('a');
  const draft = await createEvent(org, { name: 'D', startsAt: futureDate(), location: 'Bar', capacity: 5, price: '50.00' });

  // corpo invalido (cartao curto) => 422 mesmo com evento em rascunho
  let res = await api(`/events/${draft.id}/purchases`, { method: 'POST', body: { buyerEmail: 'a@b.com', cardNumber: '123' } });
  assert.equal(res.status, 422);
  assert.deepEqual(await res.json(), { error: 'invalid_request' });

  // email ausente => 422
  res = await api(`/events/${draft.id}/purchases`, { method: 'POST', body: { cardNumber: '4000000000000001' } });
  assert.equal(res.status, 422);

  // corpo valido, evento em rascunho => 404
  res = await api(`/events/${draft.id}/purchases`, { method: 'POST', body: { buyerEmail: 'a@b.com', cardNumber: '4000000000000001' } });
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: 'event_not_available' });
});

test('evento inexistente => 404; cancelado => 404; sem vaga => 409', async () => {
  const org = await makeOrganizer('a');

  let res = await api('/events/evt_inexistente/purchases', { method: 'POST', body: { buyerEmail: 'a@b.com', cardNumber: '4000000000000001' } });
  assert.equal(res.status, 404);

  const cancelled = await makePublishedEvent(org, { capacity: 2 });
  await cancelEvent(org, cancelled.id);
  res = await api(`/events/${cancelled.id}/purchases`, { method: 'POST', body: { buyerEmail: 'a@b.com', cardNumber: '4000000000000001' } });
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: 'event_not_available' });

  const full = await makePublishedEvent(org, { capacity: 1 });
  await api(`/events/${full.id}/purchases`, { method: 'POST', body: { buyerEmail: 'a@b.com', cardNumber: '4000000000000001' } });
  res = await api(`/events/${full.id}/purchases`, { method: 'POST', body: { buyerEmail: 'b@b.com', cardNumber: '4000000000000001' } });
  assert.equal(res.status, 409);
  assert.deepEqual(await res.json(), { error: 'sold_out' });
});

test('GET /tickets/:id retorna o contrato; inexistente => 404 ticket_not_found', async () => {
  const org = await makeOrganizer('a');
  const event = await makePublishedEvent(org, { capacity: 2 });
  const buy = await api(`/events/${event.id}/purchases`, { method: 'POST', body: { buyerEmail: 'a@b.com', cardNumber: '4000000000000001' } });
  const { ticketId, code } = await buy.json();

  const res = await api(`/tickets/${ticketId}`);
  assert.equal(res.status, 200);
  const t = await res.json();
  assert.equal(t.ticketId, ticketId);
  assert.equal(t.code, code);
  assert.equal(t.eventId, event.id);
  assert.equal(t.status, 'pending');
  assert.equal(t.checkedIn, false);

  const missing = await api('/tickets/tkt_missing');
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'ticket_not_found' });
});

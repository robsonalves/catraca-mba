import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { pool, closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { createPurchase, findTicketById } from '../src/purchases/service.js';
import { processDueGatewayJobs } from '../src/gateway/worker-loop.js';
import { performCheckin, CHECKIN_MESSAGES } from '../src/checkin/service.js';
import { cancelEvent, getEventById } from '../src/events/service.js';
import {
  resetDb,
  makeOrganizer,
  makePublishedEvent,
  CARD_APPROVE_FAST,
  CARD_APPROVE_SLOW,
} from './helpers.js';

before(async () => {
  await runMigrations();
});
after(async () => {
  await closePool();
});
beforeEach(async () => {
  await resetDb();
});

async function buyConfirmed(eventId) {
  const t = await createPurchase({ eventId, buyerEmail: 'x@test.dev', cardNumber: CARD_APPROVE_FAST, channel: 'partner' });
  await pool.query("UPDATE gateway_jobs SET resolve_at = now() - interval '1 second' WHERE ticket_id = $1", [t.id]);
  await processDueGatewayJobs();
  return findTicketById(t.id);
}

// R10: a ordem das mensagens e verificada exatamente.
test('check-in segue a ordem de mensagens de R10', async () => {
  const org = await makeOrganizer('a');
  const e1 = await makePublishedEvent(org, { capacity: 5 });
  const e2 = await makePublishedEvent(org, { capacity: 5 });

  const confirmed = await buyConfirmed(e1.id);
  const pending = await createPurchase({ eventId: e1.id, buyerEmail: 'p@test.dev', cardNumber: CARD_APPROVE_SLOW, channel: 'partner' });
  const otherEvent = await buyConfirmed(e2.id);

  // codigo inexistente
  assert.equal((await performCheckin(e1, 'ZZZZZZZZ')).message, CHECKIN_MESSAGES.INVALID);
  // codigo de outro evento
  assert.equal((await performCheckin(e1, otherEvent.code)).message, CHECKIN_MESSAGES.INVALID);
  // ingresso pendente
  assert.equal((await performCheckin(e1, pending.code)).message, CHECKIN_MESSAGES.NOT_CONFIRMED);
  // confirmado => entrada liberada
  assert.equal((await performCheckin(e1, confirmed.code)).message, CHECKIN_MESSAGES.ALLOWED);
  // de novo => ja utilizado
  assert.equal((await performCheckin(e1, confirmed.code)).message, CHECKIN_MESSAGES.ALREADY_USED);
});

test('check-in em evento cancelado retorna Evento cancelado', async () => {
  const org = await makeOrganizer('a');
  const e1 = await makePublishedEvent(org, { capacity: 5 });
  const confirmed = await buyConfirmed(e1.id);

  await cancelEvent(org, e1.id);
  const cancelled = await getEventById(e1.id);
  assert.equal((await performCheckin(cancelled, confirmed.code)).message, CHECKIN_MESSAGES.CANCELLED);
});

import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { pool, closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { availableSeats, createPurchase, findTicketById } from '../src/purchases/service.js';
import { processDueGatewayJobs } from '../src/gateway/worker-loop.js';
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

// R11: ao cancelar, confirmados viram estornados e pendentes viram cancelados;
// resposta do gateway que chegue depois nao muda nenhum deles.
test('cancelamento estorna confirmados, cancela pendentes e ignora gateway tardio', async () => {
  const org = await makeOrganizer('a');
  const event = await makePublishedEvent(org, { capacity: 5 });

  const confirmedTicket = await createPurchase({ eventId: event.id, buyerEmail: 'c@test.dev', cardNumber: CARD_APPROVE_FAST, channel: 'partner' });
  await pool.query("UPDATE gateway_jobs SET resolve_at = now() - interval '1 second' WHERE ticket_id = $1", [confirmedTicket.id]);
  await processDueGatewayJobs();
  assert.equal((await findTicketById(confirmedTicket.id)).status, 'confirmed');

  // pendente com cartao lento, ainda nao resolvido
  const pendingTicket = await createPurchase({ eventId: event.id, buyerEmail: 'p@test.dev', cardNumber: CARD_APPROVE_SLOW, channel: 'partner' });
  assert.equal((await findTicketById(pendingTicket.id)).status, 'pending');

  await cancelEvent(org, event.id);

  assert.equal((await findTicketById(confirmedTicket.id)).status, 'refunded');
  assert.equal((await findTicketById(pendingTicket.id)).status, 'cancelled');
  assert.equal(await availableSeats(await getEventById(event.id)), 0);

  // Gateway responde depois: o worker nao altera ingresso que nao esta pending.
  await pool.query("UPDATE gateway_jobs SET resolve_at = now() - interval '1 second' WHERE processed = false");
  await processDueGatewayJobs();
  assert.equal((await findTicketById(pendingTicket.id)).status, 'cancelled');
  assert.equal((await findTicketById(confirmedTicket.id)).status, 'refunded');
});

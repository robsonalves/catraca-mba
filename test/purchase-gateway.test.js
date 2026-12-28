import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { pool, closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { availableSeats, createPurchase, findTicketById } from '../src/purchases/service.js';
import { InvalidCardError, EventNotAvailableError } from '../src/purchases/errors.js';
import { processDueGatewayJobs } from '../src/gateway/worker-loop.js';
import { createEvent } from '../src/events/service.js';
import {
  resetDb,
  makeOrganizer,
  makePublishedEvent,
  futureDate,
  CARD_APPROVE_FAST,
  CARD_DECLINE_FAST,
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

// Antecipa os jobs do gateway e deixa o worker-loop resolve-los, sem esperar os
// atrasos reais. O desfecho e o mesmo que o worker aplicaria em producao.
async function resolveGateway() {
  await pool.query("UPDATE gateway_jobs SET resolve_at = now() - interval '1 second' WHERE processed = false");
  await processDueGatewayJobs();
}

test('compra nasce pendente e ocupa vaga (R05/R06)', async () => {
  const org = await makeOrganizer('a');
  const event = await makePublishedEvent(org, { capacity: 2 });

  const ticket = await createPurchase({
    eventId: event.id,
    buyerEmail: 'a@test.dev',
    cardNumber: CARD_APPROVE_FAST,
    channel: 'partner',
  });

  assert.equal(ticket.status, 'pending');
  assert.equal(await availableSeats(event), 1);
});

test('cartao aprovado confirma o ingresso (R08)', async () => {
  const org = await makeOrganizer('a');
  const event = await makePublishedEvent(org, { capacity: 1 });
  const ticket = await createPurchase({
    eventId: event.id,
    buyerEmail: 'a@test.dev',
    cardNumber: CARD_APPROVE_FAST,
    channel: 'partner',
  });

  await resolveGateway();
  const confirmed = await findTicketById(ticket.id);
  assert.equal(confirmed.status, 'confirmed');
  assert.equal(await availableSeats(event), 0);
});

test('cartao recusado libera a vaga (R08)', async () => {
  const org = await makeOrganizer('a');
  const event = await makePublishedEvent(org, { capacity: 1 });
  const ticket = await createPurchase({
    eventId: event.id,
    buyerEmail: 'a@test.dev',
    cardNumber: CARD_DECLINE_FAST,
    channel: 'partner',
  });
  assert.equal(await availableSeats(event), 0);

  await resolveGateway();
  const declined = await findTicketById(ticket.id);
  assert.equal(declined.status, 'declined');
  assert.equal(await availableSeats(event), 1);
});

test('cartao sem 16 digitos e rejeitado antes de criar ingresso', async () => {
  const org = await makeOrganizer('a');
  const event = await makePublishedEvent(org, { capacity: 1 });
  await assert.rejects(
    createPurchase({ eventId: event.id, buyerEmail: 'a@test.dev', cardNumber: '123', channel: 'partner' }),
    InvalidCardError,
  );
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM tickets');
  assert.equal(rows[0].n, 0);
});

test('evento em rascunho nao aceita compra (R02)', async () => {
  const org = await makeOrganizer('a');
  const draft = await createEvent(org, {
    name: 'Rascunho',
    startsAt: futureDate(),
    location: 'Bar',
    capacity: 5,
    price: '50.00',
  });
  await assert.rejects(
    createPurchase({ eventId: draft.id, buyerEmail: 'a@test.dev', cardNumber: CARD_APPROVE_FAST, channel: 'partner' }),
    EventNotAvailableError,
  );
});

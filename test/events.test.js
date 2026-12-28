import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import {
  EventOperationError,
  EventValidationError,
  cancelEvent,
  createEvent,
  updateEvent,
} from '../src/events/service.js';
import { createPurchase } from '../src/purchases/service.js';
import { resetDb, makeOrganizer, makePublishedEvent, futureDate, CARD_APPROVE_FAST } from './helpers.js';

before(async () => {
  await runMigrations();
});
after(async () => {
  await closePool();
});
beforeEach(async () => {
  await resetDb();
});

// R01: data no passado rejeitada ao criar.
test('data de inicio no passado e rejeitada (R01)', async () => {
  const org = await makeOrganizer('a');
  const past = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  await assert.rejects(
    createEvent(org, { name: 'X', startsAt: past, location: 'Bar', capacity: 5, price: '50.00' }),
    EventValidationError,
  );
});

test('lotacao menor que 1 e preco <= 0 sao rejeitados (R01)', async () => {
  const org = await makeOrganizer('a');
  await assert.rejects(
    createEvent(org, { name: 'X', startsAt: futureDate(), location: 'Bar', capacity: 0, price: '50.00' }),
    EventValidationError,
  );
  await assert.rejects(
    createEvent(org, { name: 'X', startsAt: futureDate(), location: 'Bar', capacity: 5, price: '0' }),
    EventValidationError,
  );
});

// R03: reduzir abaixo das ocupadas e rejeitado; aumentar e aceito.
test('reduzir lotacao abaixo das ocupadas e rejeitado; aumentar e aceito (R03)', async () => {
  const org = await makeOrganizer('a');
  const event = await makePublishedEvent(org, { capacity: 5 });
  await createPurchase({ eventId: event.id, buyerEmail: 'a@test.dev', cardNumber: CARD_APPROVE_FAST, channel: 'partner' });
  await createPurchase({ eventId: event.id, buyerEmail: 'b@test.dev', cardNumber: CARD_APPROVE_FAST, channel: 'partner' });

  const base = { name: event.name, startsAt: futureDate(), location: event.location, price: '100.00' };
  await assert.rejects(updateEvent(org, event.id, { ...base, capacity: 1 }), EventValidationError);

  const updated = await updateEvent(org, event.id, { ...base, capacity: 3 });
  assert.equal(updated.capacity, 3);
});

test('evento cancelado nao pode ser editado (R11)', async () => {
  const org = await makeOrganizer('a');
  const event = await makePublishedEvent(org, { capacity: 5 });
  await cancelEvent(org, event.id);
  await assert.rejects(
    updateEvent(org, event.id, { name: 'Y', startsAt: futureDate(), location: 'Bar', capacity: 5, price: '50.00' }),
    EventOperationError,
  );
});

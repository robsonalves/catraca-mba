import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { pool, closePool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { createPurchase, findTicketById } from '../src/purchases/service.js';
import { processDueGatewayJobs } from '../src/gateway/worker-loop.js';
import { buildPanel } from '../src/panel/service.js';
import { performCheckin } from '../src/checkin/service.js';
import { getEventById, updateEvent } from '../src/events/service.js';
import { resetDb, makeOrganizer, makePublishedEvent, CARD_APPROVE_FAST } from './helpers.js';

before(async () => {
  await runMigrations();
});
after(async () => {
  await closePool();
});
beforeEach(async () => {
  await resetDb();
});

async function confirm(eventId) {
  const t = await createPurchase({ eventId, buyerEmail: 'x@test.dev', cardNumber: CARD_APPROVE_FAST, channel: 'partner' });
  await pool.query("UPDATE gateway_jobs SET resolve_at = now() - interval '1 second' WHERE ticket_id = $1", [t.id]);
  await processDueGatewayJobs();
  return findTicketById(t.id);
}

// R12 + R03: receita usa o preco vigente em cada compra; um check-in conta.
test('painel reflete confirmados, receita por preco vigente e check-ins', async () => {
  const org = await makeOrganizer('a');
  const event = await makePublishedEvent(org, { capacity: 3, priceCents: 10000 }); // R$ 100

  const t1 = await confirm(event.id); // comprado a 100
  const t2 = await confirm(event.id); // comprado a 100

  // muda o preco para R$ 150: vale so para compras futuras (R03)
  await updateEvent(org, event.id, { name: event.name, startsAt: event.starts_at, location: event.location, capacity: 3, price: '150.00' });
  const t3 = await confirm(event.id); // comprado a 150

  await performCheckin(await getEventById(event.id), t1.code);

  const panel = await buildPanel(await getEventById(event.id));
  assert.equal(panel.confirmed, 3);
  assert.equal(panel.pending, 0);
  assert.equal(panel.checkins, 1);
  assert.equal(panel.availableSeats, 0);
  assert.equal(panel.refunded, 0);
  // 100 + 100 + 150 = 350,00 => 35000 centavos
  assert.equal(panel.revenueCents, 35000);
  void t2;
  void t3;
});

import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { closePool } from '../src/db/pool.js';
import { createPurchase } from '../src/purchases/service.js';
import { SoldOutError } from '../src/purchases/errors.js';
import { runMigrations } from '../src/db/migrate.js';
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

// R07: em evento com lotacao 5, 30 compras simultaneas resultam em exatamente 5
// reservas e 25 sold_out. As vagas ocupadas nunca passam da lotacao. Rodado em
// varias rodadas, em eventos novos, porque concorrencia que passa uma vez nao
// prova nada.
test('30 compras simultaneas em lotacao 5 => 5 reservadas, 25 sold_out (varias rodadas)', async () => {
  const org = await makeOrganizer('a');

  for (let round = 0; round < 5; round += 1) {
    const event = await makePublishedEvent(org, { capacity: 5, priceCents: 10000 });

    const attempts = Array.from({ length: 30 }, (_, i) =>
      createPurchase({
        eventId: event.id,
        buyerEmail: `carga${i}@test.dev`,
        cardNumber: CARD_APPROVE_FAST,
        channel: 'partner',
      })
        .then(() => 'ok')
        .catch((err) => {
          if (err instanceof SoldOutError) return 'sold_out';
          throw err;
        }),
    );

    const results = await Promise.all(attempts);
    const ok = results.filter((r) => r === 'ok').length;
    const soldOut = results.filter((r) => r === 'sold_out').length;

    assert.equal(ok, 5, `rodada ${round}: esperava 5 reservas, obteve ${ok}`);
    assert.equal(soldOut, 25, `rodada ${round}: esperava 25 sold_out, obteve ${soldOut}`);
  }
});

import { runMigrations } from '../src/db/migrate.js';
import { seed } from './seed.js';
import { closePool } from '../src/db/pool.js';

// Passo one-shot do compose: migra e popula a seed de forma idempotente, depois
// sai. app e worker so sobem apos este servico concluir com sucesso.
async function main() {
  await runMigrations();
  await seed();
  await closePool();
  console.log('[init] migrations + seed concluidos');
  process.exit(0);
}

main().catch((err) => {
  console.error('[init] failed', err);
  process.exit(1);
});

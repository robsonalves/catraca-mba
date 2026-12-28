import { upsertOrganizer, upsertParticipant } from '../src/auth/service.js';
import { closePool } from '../src/db/pool.js';

// Seed idempotente: pode rodar de novo sem erro (ON CONFLICT no email).
// Cria dois organizadores e um participante. Credenciais documentadas no README.
export async function seed() {
  await upsertOrganizer({
    id: 'usr_seed_org_a',
    name: 'Organizador A',
    email: 'orga@catraca.dev',
    password: 'orga-pass-123',
  });
  await upsertOrganizer({
    id: 'usr_seed_org_b',
    name: 'Organizador B',
    email: 'orgb@catraca.dev',
    password: 'orgb-pass-123',
  });
  await upsertParticipant({
    id: 'usr_seed_part',
    name: 'Participante Seed',
    email: 'participante@catraca.dev',
    password: 'part-pass-123',
  });
  console.log('[seed] organizadores A/B e participante prontos');
}

const isMain = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isMain) {
  seed()
    .then(() => closePool())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[seed] failed', err);
      process.exit(1);
    });
}

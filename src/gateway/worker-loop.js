import { withTransaction } from '../db/pool.js';

// Processa os jobs do gateway que ja venceram. Para cada job, trava o ingresso
// e so altera se ele ainda estiver pending: isso garante R08 (aprovado ->
// confirmado, recusado -> recusado) e R11 (resposta tardia nao altera ingresso
// ja cancelado/estornado). FOR UPDATE SKIP LOCKED permite varios workers.
export async function processDueGatewayJobs(limit = 100) {
  let processed = 0;
  for (;;) {
    const did = await withTransaction(async (client) => {
      const jobRes = await client.query(
        `SELECT * FROM gateway_jobs
         WHERE processed = false AND resolve_at <= now()
         ORDER BY resolve_at
         FOR UPDATE SKIP LOCKED
         LIMIT 1`,
      );
      if (jobRes.rowCount === 0) return false;
      const job = jobRes.rows[0];

      const tRes = await client.query('SELECT * FROM tickets WHERE id = $1 FOR UPDATE', [job.ticket_id]);
      const ticket = tRes.rows[0];
      if (ticket && ticket.status === 'pending') {
        const next = job.outcome === 'approved' ? 'confirmed' : 'declined';
        await client.query('UPDATE tickets SET status = $1, updated_at = now() WHERE id = $2', [next, ticket.id]);
      }

      await client.query('UPDATE gateway_jobs SET processed = true WHERE id = $1', [job.id]);
      return true;
    });

    if (!did) break;
    processed += 1;
    if (processed >= limit) break;
  }
  return processed;
}

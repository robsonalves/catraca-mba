import { pool } from '../db/pool.js';
import { availableSeats } from '../purchases/service.js';

// Painel do evento (R12). Conta vitrine + API juntas. Receita usa o preco
// vigente no momento de cada compra (price_cents guardado no ingresso).
export async function buildPanel(event) {
  const { rows } = await pool.query(
    `SELECT
       count(*) FILTER (WHERE status = 'confirmed')                         AS confirmed,
       count(*) FILTER (WHERE status = 'pending')                           AS pending,
       count(*) FILTER (WHERE status = 'confirmed' AND checked_in)          AS checkins,
       coalesce(sum(price_cents) FILTER (WHERE status = 'confirmed'), 0)    AS revenue_cents,
       count(*) FILTER (WHERE status = 'refunded')                          AS refunded
     FROM tickets WHERE event_id = $1`,
    [event.id],
  );
  const r = rows[0];
  return {
    confirmed: Number(r.confirmed),
    pending: Number(r.pending),
    checkins: Number(r.checkins),
    availableSeats: await availableSeats(event),
    revenueCents: Number(r.revenue_cents),
    refunded: Number(r.refunded),
  };
}

import { pool, withTransaction } from '../db/pool.js';
import { newId, newTicketCode } from '../ids.js';
import { decidePayment, isValidCardNumber } from '../gateway/simulator.js';
import { EventNotAvailableError, InvalidCardError, SoldOutError } from './errors.js';

const OCCUPYING = ['pending', 'confirmed'];

// Vagas ocupadas = pendentes + confirmados (R05). Em evento cancelado as vagas
// disponiveis sao zero.
export async function availableSeats(event) {
  if (event.cancelled) return 0;
  const { rows } = await pool.query(
    `SELECT count(*)::int AS n FROM tickets WHERE event_id = $1 AND status = ANY($2)`,
    [event.id, OCCUPYING],
  );
  return Math.max(0, event.capacity - rows[0].n);
}

// Compra de UM ingresso (R06). Reserva a vaga de forma atomica (R07):
// SELECT ... FOR UPDATE na linha do evento serializa compras simultaneas do
// mesmo evento, entao a contagem de ocupadas + o insert viram uma operacao
// indivisivel. A resposta e dada ja como pending, sem esperar o gateway.
export async function createPurchase({ eventId, buyerEmail, cardNumber, channel, buyerUserId = null }) {
  // Cartao invalido e rejeitado ANTES de criar o ingresso (brief).
  if (!isValidCardNumber(cardNumber)) {
    throw new InvalidCardError();
  }

  return withTransaction(async (client) => {
    const evRes = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [eventId]);
    if (evRes.rowCount === 0) throw new EventNotAvailableError();
    const event = evRes.rows[0];

    // So evento publicado e nao cancelado aceita compras (R02).
    if (event.status !== 'published' || event.cancelled) {
      throw new EventNotAvailableError();
    }

    const occRes = await client.query(
      `SELECT count(*)::int AS n FROM tickets WHERE event_id = $1 AND status = ANY($2)`,
      [eventId, OCCUPYING],
    );
    if (occRes.rows[0].n >= event.capacity) {
      throw new SoldOutError();
    }

    // Insere o ingresso pendente, com o preco vigente do evento (R03/R12).
    const ticket = await insertPendingTicket(client, {
      eventId,
      buyerEmail,
      buyerUserId,
      channel,
      priceCents: event.price_cents,
    });

    // Materializa a resposta assincrona do gateway como um job com horario de
    // resolucao; o worker aplica o desfecho depois (R08).
    const { outcome, delayMs } = decidePayment(cardNumber);
    await client.query(
      `INSERT INTO gateway_jobs (ticket_id, outcome, resolve_at)
       VALUES ($1, $2, now() + ($3 || ' milliseconds')::interval)`,
      [ticket.id, outcome, String(delayMs)],
    );

    return ticket;
  });
}

async function insertPendingTicket(client, { eventId, buyerEmail, buyerUserId, channel, priceCents }) {
  // Colisao de code e praticamente impossivel, mas o retry mantem a unicidade
  // garantida pela constraint, sem depender de sorte.
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const id = newId('tkt');
    const code = newTicketCode();
    try {
      const { rows } = await client.query(
        `INSERT INTO tickets (id, event_id, code, buyer_email, buyer_user_id, channel, status, price_cents)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7)
         RETURNING *`,
        [id, eventId, code, buyerEmail, buyerUserId, channel, priceCents],
      );
      return rows[0];
    } catch (err) {
      if (err.code === '23505' && String(err.detail || '').includes('code')) continue;
      throw err;
    }
  }
  throw new Error('could not allocate unique ticket code');
}

export async function findTicketById(ticketId) {
  const { rows } = await pool.query('SELECT * FROM tickets WHERE id = $1', [ticketId]);
  return rows[0] || null;
}

export async function findTicketByCode(code) {
  const { rows } = await pool.query('SELECT * FROM tickets WHERE code = $1', [code]);
  return rows[0] || null;
}

export async function listTicketsForUser(userId) {
  const { rows } = await pool.query(
    `SELECT t.*, e.name AS event_name, e.starts_at AS event_starts_at
     FROM tickets t JOIN events e ON e.id = t.event_id
     WHERE t.buyer_user_id = $1
     ORDER BY t.created_at DESC`,
    [userId],
  );
  return rows;
}

// Propagacao de cancelamento (R11), lado dos ingressos. Roda na mesma transacao
// do cancelamento do evento: confirmados viram estornados, pendentes viram
// cancelados. Resposta do gateway que chegar depois nao muda nada, porque o
// worker so altera ingressos que ainda estejam pending.
export async function applyCancellationToTickets(client, eventId) {
  await client.query(
    `UPDATE tickets SET status = 'refunded', updated_at = now()
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );
  await client.query(
    `UPDATE tickets SET status = 'cancelled', updated_at = now()
     WHERE event_id = $1 AND status = 'pending'`,
    [eventId],
  );
}

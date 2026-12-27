import { pool, withTransaction } from '../db/pool.js';
import { newId } from '../ids.js';
import { applyCancellationToTickets } from '../purchases/service.js';

export class EventValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'EventValidationError';
  }
}

export class EventOperationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'EventOperationError';
  }
}

const OCCUPYING = ['pending', 'confirmed'];

async function occupiedSeats(eventId) {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS n FROM tickets WHERE event_id = $1 AND status = ANY($2)`,
    [eventId, OCCUPYING],
  );
  return rows[0].n;
}

// Valida os campos do evento (R01). A data precisa estar no futuro ao criar e
// ao editar. Retorna os campos normalizados (centavos, Date).
function normalizeAndValidate(input) {
  const errors = [];
  const name = (input.name || '').trim();
  if (!name) errors.push('Nome e obrigatorio.');

  const location = (input.location || '').trim();
  if (!location) errors.push('Local e obrigatorio.');

  const capacity = Number.parseInt(input.capacity, 10);
  if (!Number.isInteger(capacity) || capacity < 1) errors.push('Lotacao deve ser inteiro >= 1.');

  const priceCents = parsePriceToCents(input.price);
  if (priceCents === null || priceCents <= 0) errors.push('Preco deve ser maior que zero.');

  const startsAt = parseDate(input.startsAt);
  if (!startsAt) {
    errors.push('Data/hora de inicio invalida.');
  } else if (startsAt.getTime() <= Date.now()) {
    errors.push('A data de inicio precisa estar no futuro.');
  }

  if (errors.length > 0) throw new EventValidationError(errors.join(' '));
  return { name, location, capacity, priceCents, startsAt };
}

export function parsePriceToCents(price) {
  if (price === null || price === undefined || price === '') return null;
  const normalized = String(price).replace(/\s/g, '').replace(',', '.');
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 100);
}

function parseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function createEvent(organizerId, input) {
  const v = normalizeAndValidate(input);
  const id = newId('evt');
  const { rows } = await pool.query(
    `INSERT INTO events (id, organizer_id, name, starts_at, location, capacity, price_cents, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft') RETURNING *`,
    [id, organizerId, v.name, v.startsAt.toISOString(), v.location, v.capacity, v.priceCents],
  );
  return rows[0];
}

// R13: so retorna o evento se pertencer ao organizador. Acesso direto ao
// endereco de gestao de um evento de outro organizador cai aqui e volta null.
export async function getEventForOrganizer(organizerId, eventId) {
  const { rows } = await pool.query('SELECT * FROM events WHERE id = $1 AND organizer_id = $2', [
    eventId,
    organizerId,
  ]);
  return rows[0] || null;
}

export async function getEventById(eventId) {
  const { rows } = await pool.query('SELECT * FROM events WHERE id = $1', [eventId]);
  return rows[0] || null;
}

export async function updateEvent(organizerId, eventId, input) {
  const event = await getEventForOrganizer(organizerId, eventId);
  if (!event) throw new EventOperationError('Evento nao encontrado.');
  // Evento cancelado nao pode ser editado (R11).
  if (event.cancelled) throw new EventOperationError('Evento cancelado nao pode ser editado.');

  const v = normalizeAndValidate(input);

  // R03: a lotacao nunca pode ficar menor que as vagas ocupadas.
  const occupied = await occupiedSeats(eventId);
  if (v.capacity < occupied) {
    throw new EventValidationError(
      `Lotacao (${v.capacity}) nao pode ser menor que as vagas ocupadas (${occupied}).`,
    );
  }

  const { rows } = await pool.query(
    `UPDATE events SET name=$1, starts_at=$2, location=$3, capacity=$4, price_cents=$5, updated_at=now()
     WHERE id=$6 RETURNING *`,
    [v.name, v.startsAt.toISOString(), v.location, v.capacity, v.priceCents, eventId],
  );
  return rows[0];
}

export async function publishEvent(organizerId, eventId) {
  const event = await getEventForOrganizer(organizerId, eventId);
  if (!event) throw new EventOperationError('Evento nao encontrado.');
  if (event.cancelled) throw new EventOperationError('Evento cancelado nao pode ser publicado.');
  const { rows } = await pool.query(
    `UPDATE events SET status='published', updated_at=now() WHERE id=$1 RETURNING *`,
    [eventId],
  );
  return rows[0];
}

// R11: cancelamento irreversivel de evento publicado. Na mesma transacao marca
// o evento como cancelado e propaga aos ingressos (confirmados->estornados,
// pendentes->cancelados). So evento publicado e nao cancelado pode cancelar.
export async function cancelEvent(organizerId, eventId) {
  return withTransaction(async (client) => {
    const res = await client.query(
      'SELECT * FROM events WHERE id = $1 AND organizer_id = $2 FOR UPDATE',
      [eventId, organizerId],
    );
    const event = res.rows[0];
    if (!event) throw new EventOperationError('Evento nao encontrado.');
    if (event.status !== 'published') throw new EventOperationError('So evento publicado pode ser cancelado.');
    if (event.cancelled) throw new EventOperationError('Evento ja cancelado.');

    await client.query(
      `UPDATE events SET cancelled = true, cancelled_at = now(), updated_at = now() WHERE id = $1`,
      [eventId],
    );
    await applyCancellationToTickets(client, eventId);
    return { ...event, cancelled: true };
  });
}

export async function listOrganizerEvents(organizerId) {
  const { rows } = await pool.query(
    'SELECT * FROM events WHERE organizer_id = $1 ORDER BY created_at DESC',
    [organizerId],
  );
  return rows;
}

// Vitrine e API de parceiros: apenas publicados e nao cancelados (R02).
export async function listPublishedEvents() {
  const { rows } = await pool.query(
    `SELECT * FROM events WHERE status = 'published' AND cancelled = false ORDER BY starts_at ASC`,
  );
  return rows;
}

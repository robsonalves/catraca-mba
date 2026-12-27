import { pool, withTransaction } from '../db/pool.js';
import { findTicketByCode } from '../purchases/service.js';

export const CHECKIN_MESSAGES = {
  INVALID: 'Ingresso invalido para este evento',
  CANCELLED: 'Evento cancelado',
  NOT_CONFIRMED: 'Ingresso nao confirmado',
  ALREADY_USED: 'Ingresso ja utilizado',
  ALLOWED: 'Entrada liberada',
};

// R10: a primeira situacao verdadeira da lista, na ordem, define a mensagem.
// Apenas "Entrada liberada" muta o estado (marca checked_in), dentro de uma
// transacao com FOR UPDATE para evitar check-in duplo concorrente.
export async function performCheckin(event, rawCode) {
  const code = (rawCode || '').trim();
  const ticket = await findTicketByCode(code);

  if (!ticket || ticket.event_id !== event.id) {
    return { message: CHECKIN_MESSAGES.INVALID, allowed: false };
  }
  if (event.cancelled) {
    return { message: CHECKIN_MESSAGES.CANCELLED, allowed: false };
  }

  return withTransaction(async (client) => {
    const res = await client.query('SELECT * FROM tickets WHERE id = $1 FOR UPDATE', [ticket.id]);
    const fresh = res.rows[0];
    if (fresh.status !== 'confirmed') {
      return { message: CHECKIN_MESSAGES.NOT_CONFIRMED, allowed: false };
    }
    if (fresh.checked_in) {
      return { message: CHECKIN_MESSAGES.ALREADY_USED, allowed: false };
    }
    await client.query('UPDATE tickets SET checked_in = true, updated_at = now() WHERE id = $1', [fresh.id]);
    return { message: CHECKIN_MESSAGES.ALLOWED, allowed: true };
  });
}

export async function findTicketByCodePublic(code) {
  const { rows } = await pool.query('SELECT * FROM tickets WHERE code = $1', [(code || '').trim()]);
  return rows[0] || null;
}

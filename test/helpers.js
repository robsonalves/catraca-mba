import { pool } from '../src/db/pool.js';
import { upsertOrganizer, upsertParticipant } from '../src/auth/service.js';
import { createEvent, publishEvent } from '../src/events/service.js';
import { newId } from '../src/ids.js';

export async function resetDb() {
  await pool.query('TRUNCATE gateway_jobs, tickets, events, users RESTART IDENTITY CASCADE');
}

export async function makeOrganizer(suffix = 'a') {
  const id = `usr_org_${suffix}`;
  await upsertOrganizer({ id, name: `Org ${suffix}`, email: `org_${suffix}@test.dev`, password: 'secret123' });
  return id;
}

export async function makeParticipant(suffix = 'p') {
  const id = `usr_part_${suffix}`;
  await upsertParticipant({ id, name: `Part ${suffix}`, email: `part_${suffix}@test.dev`, password: 'secret123' });
  return id;
}

export function futureDate(daysAhead = 30) {
  return new Date(Date.now() + daysAhead * 24 * 3600 * 1000).toISOString();
}

export async function makePublishedEvent(organizerId, { capacity = 5, priceCents = 10000 } = {}) {
  const event = await createEvent(organizerId, {
    name: `Evento ${newId('e')}`,
    startsAt: futureDate(),
    location: 'Bar do Teste',
    capacity,
    price: (priceCents / 100).toFixed(2),
  });
  return publishEvent(organizerId, event.id);
}

export const CARD_APPROVE_FAST = '4000000000000001';
export const CARD_DECLINE_FAST = '4000000000000002';
export const CARD_APPROVE_SLOW = '4000000000000003';

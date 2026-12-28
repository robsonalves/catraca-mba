import bcrypt from 'bcryptjs';
import { pool } from '../db/pool.js';
import { newId } from '../ids.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_RE.test(email);
}

export async function registerParticipant({ name, email, password }) {
  if (!name || !name.trim()) throw new Error('name_required');
  if (!isValidEmail(email)) throw new Error('invalid_email');
  if (!password || password.length < 6) throw new Error('weak_password');

  const existing = await pool.query('SELECT 1 FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rowCount > 0) throw new Error('email_taken');

  const id = newId('usr');
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (id, role, name, email, password_hash)
     VALUES ($1, 'participant', $2, $3, $4) RETURNING *`,
    [id, name.trim(), email.toLowerCase(), hash],
  );
  return rows[0];
}

export async function authenticate(email, password) {
  if (!isValidEmail(email) || !password) return null;
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
  const user = rows[0];
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.password_hash);
  return ok ? user : null;
}

export async function findUserById(id) {
  if (!id) return null;
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}

// Usado pela seed: cria/atualiza organizador de forma idempotente.
export async function upsertOrganizer({ id, name, email, password }) {
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (id, role, name, email, password_hash)
     VALUES ($1, 'organizer', $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash`,
    [id, name, email.toLowerCase(), hash],
  );
}

export async function upsertParticipant({ id, name, email, password }) {
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (id, role, name, email, password_hash)
     VALUES ($1, 'participant', $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash`,
    [id, name, email.toLowerCase(), hash],
  );
}

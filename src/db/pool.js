import pg from 'pg';

const { Pool } = pg;

// Cents chegam do Postgres como string (BIGINT/NUMERIC) as vezes; os valores
// aqui cabem em integer, entao o driver ja devolve number para INT.
const connectionString =
  process.env.DATABASE_URL || 'postgres://catraca:catraca@localhost:5432/catraca';

export const pool = new Pool({ connectionString, max: 20 });

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function closePool() {
  await pool.end();
}

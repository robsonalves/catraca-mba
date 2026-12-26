import pg from 'pg';

// Garante um banco dedicado para os testes, isolado do banco do produto (e do
// worker que roda nele). Deriva o banco admin "postgres" da DATABASE_URL.
const url = new URL(process.env.DATABASE_URL);
const dbName = url.pathname.slice(1);

const adminUrl = new URL(url.toString());
adminUrl.pathname = '/postgres';

const admin = new pg.Client({ connectionString: adminUrl.toString() });
await admin.connect();
const res = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
if (res.rowCount === 0) {
  await admin.query(`CREATE DATABASE ${dbName}`);
  console.log(`[ensure-test-db] criado ${dbName}`);
} else {
  console.log(`[ensure-test-db] ${dbName} ja existe`);
}
await admin.end();

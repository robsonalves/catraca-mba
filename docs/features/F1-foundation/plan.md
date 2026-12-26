# F1 — Fundacao & Harness · Plano

1. `package.json` com scripts `start`, `worker`, `migrate`, `seed`, `lint`,
   `test`, `gates`; dependencias express/ejs/pg/bcryptjs/express-session.
2. `Dockerfile` (node:20-slim) e `.dockerignore`.
3. `docker-compose.yml` com `db`, `init`, `app`, `worker`; healthchecks;
   `WEB_PORT` configuravel; banco sem porta no host.
4. `src/db/pool.js` (Pool + `withTransaction`) e runner `src/db/migrate.js` com
   `schema_migrations`.
5. Migration `001_users.sql`.
6. `src/auth/service.js` (cadastro/login/upserts) e `src/auth/middleware.js`.
7. `src/app.js` (Express, sessao, EJS, `/health`) e `src/server.js`.
8. `scripts/seed.js`, `scripts/init.js`, `scripts/ensure-test-db.js`,
   `scripts/lint.js`.
9. `scripts/up.sh`, `down.sh`, `gates.sh`, `Makefile`.
10. `AGENTS.md` + `CLAUDE.md`.
11. Teste de fumaca: migrate aplica e `/health` responde.

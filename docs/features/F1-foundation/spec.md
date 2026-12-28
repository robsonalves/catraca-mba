# F1 — Fundacao & Harness · Spec

## Objetivo
Dar a todos os agentes um ambiente que sobe de um clone limpo com um comando,
com seed, e os blocos base: banco, autenticacao por sessao e os gates.

## Decisoes tecnicas
- **Stack:** Node.js 20 (container) + Express + EJS; PostgreSQL 16 (container).
  Host so precisa de Docker/Git/Node LTS; o runtime do produto roda isolado.
- **Compose:** servicos `db`, `init` (one-shot: migrate + seed, idempotente),
  `app` e `worker`. `app`/`worker` so sobem apos `init` concluir
  (`service_completed_successfully`). O banco nao expoe porta ao host (evita
  conflito com outros Postgres na maquina); a comunicacao e pela rede interna.
- **Porta:** `WEB_PORT` (default 3000). O avaliador usa 3000.
- **Migrations:** runner proprio com `schema_migrations`; arquivos `.sql`
  ordenados; idempotente (rodar de novo nao reaplica).
- **Seed:** `upsert` por e-mail (ON CONFLICT) — roda de novo sem erro. Cria
  organizadores A/B e um participante.
- **Auth:** `express-session` (cookie httpOnly, sameSite lax); senha com bcrypt.
  Participante se cadastra; organizador so pela seed. Middlewares
  `requireParticipant`/`requireOrganizer`.
- **Gates:** `lint` (node --check em todos os .js, sem dependencia externa) +
  `migrate` + `test` (node:test). Testes rodam contra um banco de teste isolado
  (`catraca_test`), para nao disputar com o worker do produto.
- **Gateway:** modo `simulated` por padrao, sem chave real.

## Arquivos
`docker-compose.yml`, `Dockerfile`, `scripts/{up,down,gates}.sh`,
`scripts/{init,seed,ensure-test-db,lint}.js`, `src/db/*`, `src/auth/*`,
`src/app.js`, `src/server.js`, `src/ids.js`, `AGENTS.md`.

## Fora do escopo de F1
Regras de evento, compra, API de parceiros, check-in e painel (F2–F6).

#!/usr/bin/env bash
# Roda os gates do projeto (lint + migrate + testes automatizados) num container
# descartavel, contra um banco de teste isolado do produto. Passa na main.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up -d --wait db
docker compose run --rm --build --no-deps \
  -e DATABASE_URL=postgres://catraca:catraca@db:5432/catraca_test \
  app sh -lc "node scripts/ensure-test-db.js && npm run gates"
echo "Gates: OK"

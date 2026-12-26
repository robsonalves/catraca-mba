#!/usr/bin/env bash
# Derruba tudo que a subida iniciou: nenhuma porta do produto responde e nenhum
# container do projeto continua rodando. O volume do banco e preservado; use
# `docker compose down -v` para zerar os dados tambem.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose down
echo "Ambiente derrubado."

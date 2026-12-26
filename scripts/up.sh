#!/usr/bin/env bash
# Sobe todo o ambiente a partir de um clone limpo, com a seed carregada, sem
# nenhum outro passo. O servico "init" roda migrations + seed antes de app/worker.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up -d --build --wait
echo ""
echo "Catraca no ar:"
echo "  Produto (WEB):        http://localhost:3000"
echo "  API de parceiros:     http://localhost:3000/api/partner"
echo "  Chave de parceiro:    partner-key-dev-123  (header X-Api-Key)"

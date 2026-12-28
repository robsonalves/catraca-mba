# AGENTS.md — Catraca

Porta de entrada para agentes (implementadores, avaliadores e corretores). Leia
este arquivo antes de qualquer tarefa. Se a sua ferramenta lê outro arquivo
(ex.: `CLAUDE.md`), ele aponta para este.

## O que e a Catraca

MVP de venda de ingressos para eventos pequenos, construido em modo agente com
SDD (Spec-Driven Development). Stack: Node.js + Express + EJS (web + API de
parceiros no mesmo servico), PostgreSQL e um worker de gateway. Tudo roda em
container; o host so precisa de Docker, Git e Node LTS.

## Comandos

Todos a partir de um clone limpo, na raiz do projeto.

| Acao | Comando |
| --- | --- |
| Subir tudo (migra + seed + web + worker) | `./scripts/up.sh` ou `make up` |
| Derrubar tudo | `./scripts/down.sh` ou `make down` |
| Rodar os gates (lint + migrate + testes) | `./scripts/gates.sh` ou `make gates` |
| Ver logs | `make logs` |

- `./scripts/up.sh` sobe o ambiente e carrega a seed sem nenhum passo extra.
  O produto fica em `http://localhost:3000` (configuravel via `WEB_PORT`).
- Os gates rodam num container descartavel, contra um banco de teste isolado do
  produto, e passam na `main`.
- Modo padrao: gateway **simulado**, sem nenhuma chave real.

## Enderecos e credenciais

- Produto (WEB): `http://localhost:3000`
- API de parceiros: `http://localhost:3000/api/partner` — header `X-Api-Key`
- Chave de parceiro: `partner-key-dev-123`
- Organizador A: `orga@catraca.dev` / `orga-pass-123`
- Organizador B: `orgb@catraca.dev` / `orgb-pass-123`
- Participante (seed): `participante@catraca.dev` / `part-pass-123`

## Regras do projeto

- **Git Flow:** nada direto na `main` a nao ser merge de PR. Cada feature na sua
  branch `feature/<id>-<nome>`; integracao por PR.
- **Avaliacao independente:** quem implementa nao avalia. Cada feature e avaliada
  por um agente de contexto separado contra o `contract.md` dela. Relatorio em
  `docs/features/<F>/reports/` nao e alterado depois de commitado.
- **Gateway:** o modo padrao segue a lista de cartoes do brief (final 0001..0004).
  Nao introduza chaves reais. `GATEWAY_SPEED=fast` so existe para testes locais.
- **Concorrencia (R07):** a reserva de vaga e atomica via `SELECT ... FOR UPDATE`
  na linha do evento. Nao troque por contagem fora de transacao.
- **Segredos:** nada hardcoded fora do `.env`/compose de desenvolvimento.

## Mapa dos artefatos

| Artefato | Caminho |
| --- | --- |
| PRD (features, provides/consumes, grafo, waves, criterios) | `docs/prd.md` |
| Spec / plano / contrato por feature | `docs/features/<F>/{spec,plan,contract}.md` |
| Relatorios de avaliacao | `docs/features/<F>/reports/*.md` |
| Estado do projeto | `project-state.json` |
| Codigo do produto | `src/` |
| Testes (gate) | `test/` |
| Harness (scripts) | `scripts/` + `Makefile` + `docker-compose.yml` |

## Features (ver `docs/prd.md`)

- **F1** Fundacao & Harness — `src/db`, `src/auth`, `scripts`, compose, seed.
- **F2** Gestao de Eventos — `src/events`, `src/web/organizer-routes.js`, views organizer.
- **F3** Motor de Compra & Gateway — `src/purchases`, `src/gateway`, `src/worker.js`.
- **F4** Vitrine & Meus Ingressos — `src/web/storefront-routes.js`, views storefront/participant.
- **F5** API de Parceiros — `src/partner`.
- **F6** Check-in & Painel — `src/checkin`, `src/panel`.

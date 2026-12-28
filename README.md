# Catraca

Venda de ingressos para eventos pequenos (shows em bar, workshops, meetups).
MVP construido **em modo agente** com SDD: o brief da fundadora virou um PRD com
features que se conectam, cada feature foi implementada em branch e integrada por
PR, e cada uma foi avaliada por um agente separado do implementador. O produto
sobe com um unico comando e passa no fluxo do avaliador.

## Como rodar

Pre-requisitos no host: **Docker**, **Git** e **Node LTS**. Nada mais — o runtime
do produto (Node + Postgres) roda em container.

```bash
./scripts/up.sh      # ou: make up     — sobe tudo (migra + seed + web + worker)
./scripts/down.sh    # ou: make down   — derruba tudo
./scripts/gates.sh   # ou: make gates  — lint + migrate + testes (passa na main)
```

`./scripts/up.sh` sobe o ambiente a partir de um clone limpo, com a seed
carregada, **sem nenhum passo extra**. O modo padrao usa o **gateway simulado**,
sem nenhuma chave real.

> Para rodar junto de outro servico que ja ocupe a porta 3000:
> `WEB_PORT=8090 ./scripts/up.sh`. Para encurtar os cartoes lentos em testes
> locais (nao e o modo do avaliador): `GATEWAY_SPEED=fast`.

## Enderecos

- **Produto (WEB):** `http://localhost:3000`
- **API de parceiros ($API):** `http://localhost:3000/api/partner` — header `X-Api-Key`

## Credenciais (seed)

| Papel | E-mail | Senha |
| --- | --- | --- |
| Organizador A | `orga@catraca.dev` | `orga-pass-123` |
| Organizador B | `orgb@catraca.dev` | `orgb-pass-123` |
| Participante | `participante@catraca.dev` | `part-pass-123` |

- **Chave de parceiro ($KEY):** `partner-key-dev-123`

Participantes tambem podem se cadastrar pela propria interface (`/register`).

## Gateway de pagamento simulado

Modo padrao (o do avaliador), por final do numero do cartao (16 digitos):

| Final | Resultado | Resposta |
| --- | --- | --- |
| 0001 | aprovado | 2–5s |
| 0002 | recusado | 2–5s |
| 0003 | aprovado | 30–40s |
| 0004 | recusado | 30–40s |
| outro | recusado | 2–5s |

## Mapa dos artefatos

| Artefato | Caminho |
| --- | --- |
| PRD (features, provides/consumes, grafo, waves, criterios R01–R13) | [`docs/prd.md`](docs/prd.md) |
| Porta de entrada dos agentes | [`AGENTS.md`](AGENTS.md) (e [`CLAUDE.md`](CLAUDE.md) aponta pra ele) |
| Arquivo de estado do projeto | [`project-state.json`](project-state.json) |
| F1 Fundacao & Harness | [`docs/features/F1-foundation/`](docs/features/F1-foundation/) |
| F2 Gestao de Eventos | [`docs/features/F2-event-management/`](docs/features/F2-event-management/) |
| F3 Motor de Compra & Gateway | [`docs/features/F3-purchase-core/`](docs/features/F3-purchase-core/) |
| F4 Vitrine & Meus Ingressos | [`docs/features/F4-storefront/`](docs/features/F4-storefront/) |
| F5 API de Parceiros | [`docs/features/F5-partner-api/`](docs/features/F5-partner-api/) |
| F6 Check-in & Painel | [`docs/features/F6-checkin-panel/`](docs/features/F6-checkin-panel/) |

Cada pasta de feature tem `spec.md`, `plan.md`, `contract.md` e `reports/`
(relatorios de avaliacao). Codigo do produto em `src/`; testes em `test/`;
harness em `scripts/` + `docker-compose.yml` + `Makefile`.

## PRs das waves

As features foram entregues em waves (ver `docs/prd.md`), integradas por PR.
Duas waves foram implementadas **em paralelo**, em branches separadas ao mesmo
tempo (os primeiros commits de cada branch da wave sao anteriores aos ultimos
commits da outra):

| Wave | PRs |
| --- | --- |
| Wave 1 — F1 | [#1](https://github.com/robsonalves/catraca-mba/pull/1) |
| **Wave 2 (paralela) — F2 ‖ F3** | [#2](https://github.com/robsonalves/catraca-mba/pull/2) · [#3](https://github.com/robsonalves/catraca-mba/pull/3) |
| **Wave 3 (paralela) — F4 ‖ F5** | [#4](https://github.com/robsonalves/catraca-mba/pull/4) · [#5](https://github.com/robsonalves/catraca-mba/pull/5) |
| Wave 4 — F6 | [#6](https://github.com/robsonalves/catraca-mba/pull/6) |

Prova do paralelismo da Wave 2 (datas dos commits, interleaved):

```
2026-12-27 09:00  feat(f2): modelo e ciclo de vida de eventos      (F2, 1o commit)
2026-12-27 09:10  feat(f3): schema de ingressos e gateway simulado (F3, 1o commit)
2026-12-27 09:20  feat(f2): area do organizador e isolamento       (F2, ultimo)
2026-12-27 09:30  feat(f3): reserva atomica e worker               (F3, ultimo)
```

O 1o commit de F2 (09:00) e anterior ao ultimo de F3 (09:30), e o 1o de F3
(09:10) e anterior ao ultimo de F2 (09:20) — desenvolvimento simultaneo.

## Decisoes

**Stack.** Node.js + Express + EJS para web e API de parceiros no mesmo servico,
PostgreSQL e um worker separado para o gateway. Escolha pela restricao do
avaliador (so Node LTS no host; o resto em container) e por manter o MVP
pequeno: nada de framework de front (nenhum criterio avalia design), servidor
renderizando HTML.

**R07 (lotacao sob concorrencia).** A reserva de vaga e **atomica**: `createPurchase`
abre uma transacao, trava a linha do evento com `SELECT ... FOR UPDATE`, conta as
vagas ocupadas (pendentes + confirmados) e so insere o ingresso se houver vaga.
O `FOR UPDATE` serializa as compras simultaneas do **mesmo** evento, tornando
contagem+insert indivisiveis; por isso as vagas nunca passam da lotacao. Provado
por teste automatizado (30 compras simultaneas em lotacao 5 => exatamente 5
reservas e 25 `sold_out`, em varias rodadas) e pelo passo de rajada do fluxo do
avaliador.

**Resposta assincrona do gateway.** A compra responde na hora, como `pending`,
sem esperar o gateway. O desfecho e o atraso vem do final do cartao e sao
materializados num `gateway_job` com `resolve_at = agora + atraso` e `outcome`
pre-calculado. Um **worker** em processo separado faz polling dos jobs vencidos e
aplica o desfecho **apenas se o ingresso ainda estiver `pending`** (aprovado ->
confirmado, recusado -> recusado + vaga liberada). Essa condicao tambem garante
R11: ao cancelar o evento, os ingressos ja viram estornados/cancelados na
transacao do cancelamento, e uma resposta tardia do gateway nao os altera.

**Avaliacao isolada do implementador.** Cada feature foi avaliada por um
**subagente de contexto vazio** (outra sessao, sem acesso ao raciocinio de quem
implementou), que exercitou o `contract.md` da feature contra o produto rodando e
gravou um relatorio em `docs/features/<F>/reports/`, com data, commit avaliado,
ferramenta e veredito por item com evidencia. O relatorio nao e alterado depois
de commitado. Ao final, o fluxo do avaliador foi rodado na `main`, a partir de um
clone limpo, para pegar regressoes na integracao entre as features.

## Fora de escopo

Deploy, gateway real, e-mail/notificacoes, app mobile e design, cadastro de
organizador pelo produto, mais de um ingresso por compra, mapa de assentos,
cancelamento/transferencia de ingresso pelo participante, tempo real. Ver a
secao "Fora de escopo" do PRD.

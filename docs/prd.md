# PRD — Catraca

MVP de venda de ingressos para eventos pequenos, construido em modo agente.
Este PRD transforma o brief da fundadora em features que se conectam. O brief e
a fonte das regras (R01–R13); aqui elas viram criterios rastreaveis, inclusive
os que atravessam features.

## Visao do produto

Visitantes veem a vitrine; participantes se cadastram, compram um ingresso por
vez e veem os proprios ingressos; organizadores (da seed) criam e operam
eventos; parceiros vendem pela API autenticada por chave. O pagamento passa por
um gateway simulado assincrono. A tensao do produto esta na integracao: features
corretas isoladamente quebram quando se encontram (lotacao sob concorrencia,
cancelamento vs. resposta tardia do gateway, painel somando o que nao devia).

## Glossario de estados do ingresso

`pending` (pendente) · `confirmed` (confirmado) · `declined` (recusado) ·
`cancelled` (cancelado) · `refunded` (estornado). `checkedIn` e informacao a
parte do status.

## Features

Cada feature tem um ID. "Provê" e o que ela entrega para as outras; "Consome" e
o que depende de outra feature.

### F1 — Fundacao & Harness
Base de tudo: schema e migrations, seed idempotente (2 organizadores + 1
participante + chave de parceiro), autenticacao por sessao (cadastro/login de
participante, login de organizador), docker-compose (web + worker + banco),
scripts de subir/derrubar/gates, `AGENTS.md`.
- **Provê:** `auth-session`, `db-schema`, `harness` (up/down/gates), `seed`.
- **Consome:** —.

### F2 — Gestao de Eventos (Organizador)
Area de organizador, CRUD de eventos, publicacao, cancelamento, pagina de gestao
com endereco proprio, isolamento entre organizadores.
- **Provê:** `event-lifecycle` (criar/editar/publicar/cancelar), `management-page`,
  `published-events` (consulta de publicados), `cancel-hook`.
- **Consome:** `auth-session` (F1), `db-schema` (F1), `cancel-propagation` (F3).

### F3 — Motor de Compra & Gateway
Servico de compra com reserva de vaga atomica, contagem de ocupacao, codigo
unico de ingresso, gateway simulado + worker que resolve a resposta assincrona,
propagacao de cancelamento aos ingressos.
- **Provê:** `purchase-core` (comprar 1 ingresso), `seat-accounting` (vagas
  ocupadas/disponiveis), `gateway-worker`, `ticket-codes`, `cancel-propagation`.
- **Consome:** `db-schema` (F1), `event-lifecycle`/`published-events` (F2).

### F4 — Vitrine & Meus Ingressos (Web do Participante)
Vitrine de eventos publicados, pagina do evento com compra pelo participante,
"Ingressos esgotados", "Meus ingressos".
- **Provê:** `web-storefront`.
- **Consome:** `published-events` (F2), `purchase-core`/`seat-accounting` (F3),
  `auth-session` (F1).

### F5 — API de Parceiros
Tres rotas de contrato fixo (`GET /events`, `POST /events/:id/purchases`,
`GET /tickets/:id`), autenticacao por `X-Api-Key`, ordem e codigos de erro.
- **Provê:** `partner-api`.
- **Consome:** `published-events` (F2), `purchase-core`/`seat-accounting`/
  `ticket-codes` (F3).

### F6 — Check-in & Painel
Check-in com a ordem de mensagens de R10 e painel do evento com as contagens de
R12 (vitrine + API juntas).
- **Provê:** `checkin`, `panel`.
- **Consome:** `event-lifecycle` (F2), `purchase-core`/`seat-accounting` (F3).

## Grafo de dependencias

```
            F1 (fundacao/harness/auth/db)
           /        \            \
          v          v            v
        F2  <----cancel seam---->  F3
       (eventos)                (compra/gateway)
         |   \                   /   |
         |    \                 /    |
         v     v               v     v
        F4      \             /      F5
      (vitrine)  \           /    (API parceiros)
            \      v         v      /
             \      F6 (checkin/painel)
              \    /       \       /
               consome F2 + F3
```

Arestas (dependencias) e o provider -> consumer:
- E1: F1 `auth-session` -> F2, F4
- E2: F1 `db-schema` -> F2, F3
- E3: F2 `published-events` -> F3, F4, F5
- E4: F2 `event-lifecycle` -> F6
- E5: F3 `purchase-core`/`seat-accounting` -> F4, F5, F6
- E6: F3 `ticket-codes` -> F5, F6
- E7: F2 `cancel-hook` <-> F3 `cancel-propagation` (costura mutua da wave paralela)

## Waves

- **Wave 1:** F1. (fundacao; ninguem comeca sem ela)
- **Wave 2 (paralela):** F2 ‖ F3. Duas features ao mesmo tempo, em branches
  separadas, com a costura E7 (cancelamento) integrada por PR. **Esta e a wave
  cuja execucao paralela e comprovada pelos PRs.**
- **Wave 3 (paralela):** F4 ‖ F5. Dois canais de venda independentes sobre o
  mesmo motor de compra.
- **Wave 4:** F6. Check-in e painel, que consomem todas as anteriores.

## Criterios de aceite por feature

Cada regra do brief (R01–R13) aparece em ao menos um criterio. Criterios
marcados **[cross Ex]** comprovam uma dependencia do grafo.

### F1 — Fundacao & Harness
- F1.1 Em clone limpo, `./scripts/up.sh` deixa o produto acessivel com a seed
  carregada, sem passo extra.
- F1.2 `./scripts/down.sh` encerra tudo: nenhuma porta do produto responde e
  nenhum container do projeto segue rodando; subir de novo funciona, inclusive a
  seed (idempotente).
- F1.3 `./scripts/gates.sh` roda lint + migrate + testes e passa na `main`.
- F1.4 A seed cria organizador A, organizador B e um participante; credenciais e
  chave de parceiro no README.
- F1.5 Participante se cadastra (nome, e-mail, senha), entra e sai; organizador
  nao se cadastra pelo produto.
- F1.6 Modo padrao sobe e vende com gateway simulado, sem nenhuma chave real.

### F2 — Gestao de Eventos
- F2.1 (**R01**) Evento tem nome, inicio, local, lotacao (inteiro >= 1) e preco
  (> 0); data de inicio no futuro ao criar e ao editar; passado e rejeitado.
- F2.2 (**R02**) Evento nasce rascunho; so publicado e nao cancelado aparece na
  vitrine/listagem e aceita compras.
- F2.3 (**R03**) Lotacao nunca menor que as vagas ocupadas; mudanca de preco vale
  so para compras feitas depois.
- F2.4 (**R04**) Cada evento tem pagina de gestao com endereco proprio onde o
  organizador edita, publica, cancela, faz check-in e ve o painel.
- F2.5 (**R11**) Organizador cancela evento publicado; cancelamento irreversivel;
  evento sai da vitrine e da API, nao vende nem pode ser editado/republicado.
- F2.6 (**R13**) Cada organizador so ve e opera os proprios eventos, inclusive
  pelo acesso direto ao endereco da pagina de gestao; participante e visitante
  nao acessam a area de organizador.
- F2.7 **[cross E1]** Sem sessao de organizador valida, a area de organizador
  redireciona ao login (consome `auth-session` de F1).

### F3 — Motor de Compra & Gateway
- F3.1 (**R05**) Vagas ocupadas = pendentes + confirmados; disponiveis = lotacao
  − ocupadas; em evento cancelado, zero.
- F3.2 (**R06**) Cada compra e de um ingresso, nasce pendente, ocupa vaga e e
  respondida sem esperar o gateway.
- F3.3 (**R07**) Sem vaga, a compra e recusada; as vagas ocupadas nunca passam da
  lotacao, nem com compras simultaneas (prova: 30 simultaneas em lotacao 5 =>
  5 reservas, 25 recusas, em varias rodadas).
- F3.4 (**R08**) Gateway aprova -> confirmado; recusa -> recusado e vaga liberada.
- F3.5 (**R09**) Cada ingresso tem codigo unico usado no check-in.
- F3.6 (**R11**) Ao cancelar o evento, confirmados viram estornados e pendentes
  viram cancelados em ate 10s; resposta do gateway que chegue depois nao muda
  nenhum deles.
- F3.7 **[cross E3]** So eventos publicados e nao cancelados (de F2) aceitam
  compra; rascunho/cancelado e recusado (consome `published-events`).
- F3.8 **[cross E7]** O cancelamento do evento (F2) dispara a propagacao aos
  ingressos (F3): a `cancel-propagation` de F3 e chamada pelo `cancel-hook` de F2
  na mesma transacao.

### F4 — Vitrine & Meus Ingressos
- F4.1 (**R02**) A vitrine mostra so eventos publicados e nao cancelados.
- F4.2 (**R06/R09**) Participante compra na vitrine (nasce pendente, confirma em
  ate 5s com cartao 0001) e ve o ingresso em "Meus ingressos" com evento, status
  e codigo.
- F4.3 (**R07**) Sem vaga, a vitrine exibe "Ingressos esgotados" no lugar da
  compra ou como resposta a tentativa.
- F4.4 **[cross E3]** Um evento publicado por F2 aparece na vitrine de F4
  (consome `published-events`).
- F4.5 **[cross E5]** A compra feita na vitrine ocupa vaga e confirma pelo
  `purchase-core`/`gateway-worker` de F3; "Meus ingressos" reflete o status
  resolvido pelo worker (consome `purchase-core`/`seat-accounting`).

### F5 — API de Parceiros
- F5.1 As tres rotas seguem o contrato fixo (campos, status HTTP, codigos de
  erro).
- F5.2 Sem `X-Api-Key` ou com chave invalida, as tres rotas respondem 401
  `unauthorized`.
- F5.3 (**R07**) `GET /events` traz `availableSeats` conforme R05; sem vaga,
  `POST purchases` responde 409 `sold_out`.
- F5.4 Ordem dos erros da compra: corpo invalido 422 `invalid_request`; evento
  inexistente/rascunho/cancelado 404 `event_not_available`; sem vaga 409
  `sold_out`. `GET /tickets/:id` inexistente responde 404 `ticket_not_found`.
- F5.5 **[cross E3]** Um evento publicado por F2 aparece em `GET /events`; um
  cancelado some (consome `published-events`).
- F5.6 **[cross E5/E6]** Compras pela API contam na lotacao, no painel, no
  check-in e no cancelamento exatamente como as da vitrine, e o `ticketId`/`code`
  retornados vem do `purchase-core`/`ticket-codes` de F3.

### F6 — Check-in & Painel
- F6.1 (**R10**) No check-in, a primeira situacao verdadeira da lista define a
  mensagem exata: invalido para este evento / evento cancelado / nao confirmado /
  ja utilizado / entrada liberada.
- F6.2 (**R12**) O painel conta Confirmados, Pendentes, Check-ins, Vagas
  disponiveis, Receita (preco vigente em cada compra) e Estornados, somando
  vitrine + API.
- F6.3 **[cross E4]** O painel e o check-in operam sobre o evento gerido por F2
  (consome `event-lifecycle`); evento cancelado por F2 reflete no check-in
  ("Evento cancelado") e no painel (estornados).
- F6.4 **[cross E5/E6]** Os numeros do painel e o check-in usam os ingressos e
  codigos do `purchase-core`/`ticket-codes` de F3, incluindo compras da API.

## Cobertura das regras R01–R13

| Regra | Criterio(s) |
| --- | --- |
| R01 | F2.1 |
| R02 | F2.2, F4.1, F3.7 |
| R03 | F2.3 |
| R04 | F2.4 |
| R05 | F3.1, F5.3 |
| R06 | F3.2, F4.2 |
| R07 | F3.3, F4.3, F5.3 |
| R08 | F3.4, F4.5 |
| R09 | F3.5, F4.2 |
| R10 | F6.1 |
| R11 | F2.5, F3.6, F6.3 |
| R12 | F6.2 |
| R13 | F2.6 |

## Criterios cross-feature por dependencia

| Aresta | Provider -> Consumer | Criterio |
| --- | --- | --- |
| E1 | F1 -> F2 | F2.7 |
| E2 | F1 -> F3 | F3.7 (schema) / coberto pela subida (F1.1) |
| E3 | F2 -> F3/F4/F5 | F3.7, F4.4, F5.5 |
| E4 | F2 -> F6 | F6.3 |
| E5 | F3 -> F4/F5/F6 | F4.5, F5.6, F6.4 |
| E6 | F3 -> F5/F6 | F5.6, F6.4 |
| E7 | F2 <-> F3 | F3.8 |

## Fora de escopo

- Deploy e qualquer ambiente alem do local.
- Gateway de pagamento real, e-mail e notificacoes.
- App mobile e qualidade visual (nenhum criterio avalia design).
- Cadastro de organizador pelo produto.
- Mais de um ingresso por compra, mapa de assentos, cancelamento/transferencia de
  ingresso pelo participante.
- Atualizacao em tempo real (recarregar a pagina basta).
- Fuso horario: o fluxo usa datas com pelo menos um dia de folga.

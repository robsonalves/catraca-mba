# F3 — Motor de Compra & Gateway · Contrato

## Pre-requisitos
Ambiente no ar; um evento publicado (F2). Para testes locais sem esperar os
cartoes lentos, `GATEWAY_SPEED=fast` (o avaliador nao usa).

## Itens verificaveis

- **C3.1** (R06/R05) Uma compra pela API nasce `pending` e a listagem passa a
  mostrar `availableSeats` reduzido em 1.
- **C3.2** (R08) Com cartao `...0001`, o ingresso fica `confirmed` em ate 5s
  (`GET /api/partner/tickets/:id`).
- **C3.3** (R08) Com cartao `...0002`/`...0004`, o ingresso fica `declined` e a
  vaga volta a ficar disponivel.
- **C3.4** (R07) Em lotacao 5, `seq 30 | xargs -P 30 ... POST purchases` retorna
  exatamente 5x 202 e 25x 409; repetir em evento novo da o mesmo. As vagas nunca
  passam da lotacao.
- **C3.5** (R09) Cada compra retorna um `code` unico; dois ingressos nunca
  compartilham codigo.
- **C3.6** (R11) Apos cancelar o evento, em ate 10s os confirmados ficam
  `refunded` e os pendentes `cancelled`; um cartao lento que responda depois nao
  altera esses estados.
- **C3.7** (cross E3) Compra em evento em rascunho/cancelado e recusada
  (`event_not_available`).
- **C3.8** Cartao sem 16 digitos nao cria ingresso (nenhuma linha em `tickets`).

## Mapeamento criterio -> item

| Criterio | Item |
| --- | --- |
| F3.1 (R05) | C3.1 |
| F3.2 (R06) | C3.1 |
| F3.3 (R07) | C3.4 |
| F3.4 (R08) | C3.2, C3.3 |
| F3.5 (R09) | C3.5 |
| F3.6 (R11) | C3.6 |
| F3.7 (cross E3) | C3.7 |
| F3.8 (cross E7) | C3.6 (dispara via cancelamento de F2) |

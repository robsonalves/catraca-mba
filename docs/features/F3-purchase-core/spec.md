# F3 — Motor de Compra & Gateway · Spec

## Objetivo
O coracao transacional: comprar um ingresso, garantir a lotacao sob
concorrencia, resolver o pagamento de forma assincrona e propagar o cancelamento.

## Decisoes tecnicas
- **Reserva atomica (R07):** `createPurchase` roda em transacao, trava a linha do
  evento com `SELECT ... FOR UPDATE`, conta ocupadas (pending+confirmed) e so
  insere o ingresso se `ocupadas < lotacao`. O `FOR UPDATE` serializa as compras
  simultaneas do mesmo evento, tornando contagem+insert indivisiveis — por isso
  as vagas nunca passam da lotacao. Prova: teste de 30 compras simultaneas em
  lotacao 5 => 5 reservas, 25 sold_out, em varias rodadas.
- **R06:** a compra nasce `pending`, ja ocupa vaga e e respondida sem esperar o
  gateway.
- **Gateway assincrono (R08):** o desfecho e o atraso vem do final do cartao
  (`src/gateway/simulator.js`). Na compra, grava-se um `gateway_job` com
  `resolve_at = now() + atraso` e `outcome` pre-calculado. O `worker` (processo
  separado) resolve os jobs vencidos: trava o ingresso e so muda se ainda estiver
  `pending` (aprovado->confirmed, recusado->declined). Recusado nao conta como
  ocupada, entao a vaga e liberada automaticamente.
- **R09:** `newTicketCode` gera codigo unico (alfabeto sem ambiguidade); unicidade
  garantida por constraint + retry.
- **R11 (lado ingressos):** `applyCancellationToTickets` (chamada por F2 na
  transacao de cancelamento) poe confirmados->refunded e pendentes->cancelled.
  Como o worker so altera ingressos `pending`, resposta tardia do gateway nao
  muda nada (imunidade).
- **R03/R12:** o ingresso guarda `price_cents` do evento no momento da compra, de
  modo que mudanca de preco so vale para compras futuras e a receita usa o preco
  vigente.
- **Cartao invalido:** sem 16 digitos e rejeitado antes de criar o ingresso.

## Costura
Provê `applyCancellationToTickets` para F2 (E7); `availableSeats`/`createPurchase`
/`findTicket*` para F4, F5 e F6 (E5/E6).

## Arquivos
`src/purchases/{service,errors}.js`, `src/gateway/{simulator,worker-loop}.js`,
`src/worker.js`, `src/ids.js` (code), migration `003_tickets.sql`.

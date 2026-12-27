# F3 — Motor de Compra & Gateway · Plano

1. Migration `003_tickets.sql` (tickets + gateway_jobs + indices).
2. `src/gateway/simulator.js`: `isValidCardNumber`, `decidePayment` (desfecho +
   atraso por final do cartao).
3. `src/purchases/errors.js` (InvalidCard, EventNotAvailable, SoldOut).
4. `src/purchases/service.js`: `createPurchase` (reserva atomica R05/R06/R07),
   `availableSeats`, `findTicketById/ByCode`, `listTicketsForUser`,
   `applyCancellationToTickets` (R11, costura F2).
5. `src/gateway/worker-loop.js`: `processDueGatewayJobs` (R08 + imunidade R11).
6. `src/worker.js`: loop de polling + shutdown; servico `worker` no compose.
7. Testes: concorrencia (R07, varias rodadas), gateway confirma/recusa/libera,
   cartao invalido, cancelamento + gateway tardio (R11).

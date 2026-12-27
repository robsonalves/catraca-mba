# F4 — Vitrine & Meus Ingressos · Spec

## Objetivo
A face do participante: ver os eventos a venda, comprar um ingresso e acompanhar
os proprios ingressos.

## Decisoes tecnicas
- `src/web/storefront-routes.js`: `/` (vitrine), `/events/:id` (pagina do evento
  + compra), `/events/:id/purchase` (POST, `requireParticipant`), `/my-tickets`.
- **R02:** a vitrine e a pagina do evento usam `listPublishedEvents`/`getEventById`
  e so mostram publicado e nao cancelado.
- **R06/R09:** a compra chama `createPurchase` de F3 (canal `web`, vinculada ao
  usuario) e redireciona para "Meus ingressos", que lista evento, status (rotulo)
  e codigo. O status aparece resolvido pelo worker ao recarregar.
- **R07:** se `availableSeats <= 0`, a pagina mostra "Ingressos esgotados" no
  lugar do formulario; se a compra correr numa corrida e falhar com `SoldOut`, a
  resposta tambem exibe "Ingressos esgotados" (HTTP 409).
- Rotulos de status via `view-helpers` (pending->pendente etc.).

## Consome
`published-events` (F2), `purchase-core`/`seat-accounting` (F3), `auth-session` (F1).

## Arquivos
`src/web/storefront-routes.js`, `src/views/storefront/{index,event,not-found}.ejs`,
`src/views/participant/my-tickets.ejs`, `src/web/view-helpers.js`.

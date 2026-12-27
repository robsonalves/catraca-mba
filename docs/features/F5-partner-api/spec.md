# F5 — API de Parceiros · Spec

## Objetivo
Expor o contrato fixo que o avaliador exercita pela linha de comando, sobre o
mesmo motor de compra da vitrine.

## Decisoes tecnicas
- `src/partner/routes.js` (Router em `/api/partner`).
- **Auth:** middleware exige `X-Api-Key == PARTNER_API_KEY`; senao 401
  `{"error":"unauthorized"}`.
- **GET /events:** publicados e nao cancelados (de F2), com `availableSeats` de
  R05 (de F3) e `priceCents`.
- **POST /events/:eventId/purchases:** ordem dos erros apos a chave —
  corpo invalido (campo faltando, e-mail mal formado, cartao != 16 digitos) 422
  `invalid_request`; evento inexistente/rascunho/cancelado 404
  `event_not_available`; sem vaga 409 `sold_out`. Sucesso 202
  `{ticketId, code, status:"pending"}`.
- **GET /tickets/:ticketId:** 200 `{ticketId, code, eventId, status, checkedIn}`;
  inexistente 404 `ticket_not_found`.
- A validacao do corpo acontece no controller antes de chamar o motor, para
  garantir a ordem 422 -> 404 -> 409.
- Compras pela API usam `channel: 'partner'`, sem vinculo com conta, mas contam
  igual para lotacao, painel, check-in e cancelamento.

## Consome
`published-events` (F2), `purchase-core`/`seat-accounting`/`ticket-codes` (F3).

## Arquivos
`src/partner/routes.js` (montado em `src/app.js`).

# F5 — API de Parceiros · Contrato

## Pre-requisitos
Ambiente no ar; `$API=http://localhost:3000/api/partner`; `$KEY=partner-key-dev-123`;
um evento publicado por F2.

## Itens verificaveis

- **C5.1** As tres rotas sem `X-Api-Key` e com chave errada respondem 401
  `{"error":"unauthorized"}`.
- **C5.2** (cross E3) `GET $API/events` lista o evento publicado por F2 com
  `availableSeats` e `priceCents`; um cancelado some da lista.
- **C5.3** `POST $API/events/$E/purchases` com corpo valido responde 202 com
  `{ticketId, code, status:"pending"}`.
- **C5.4** Ordem dos erros: `cardNumber:"123"` -> 422 `invalid_request`
  (mesmo com evento em rascunho); corpo valido e evento inexistente/rascunho/
  cancelado -> 404 `event_not_available`; sem vaga -> 409 `sold_out`.
- **C5.5** `GET $API/tickets/$T` retorna `{ticketId, code, eventId, status,
  checkedIn}`; `ticketId` inexistente -> 404 `ticket_not_found`.
- **C5.6** (cross E5/E6) Uma compra pela API aparece na lotacao (availableSeats
  cai), no painel do organizador e pode ser usada no check-in — igual as da
  vitrine.

## Mapeamento criterio -> item

| Criterio | Item |
| --- | --- |
| F5.1 | C5.3, C5.5 |
| F5.2 | C5.1 |
| F5.3 (R07) | C5.2, C5.4 |
| F5.4 | C5.4, C5.5 |
| F5.5 (cross E3) | C5.2 |
| F5.6 (cross E5/E6) | C5.6 |

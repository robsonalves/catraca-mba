# F6 — Check-in & Painel · Spec

## Objetivo
Fechar o ciclo na porta do evento: validar a entrada e mostrar os numeros, com
vitrine e API somadas.

## Decisoes tecnicas
- **Check-in (R10):** `src/checkin/service.js#performCheckin` avalia a lista na
  ordem e retorna a primeira mensagem verdadeira: codigo inexistente/de outro
  evento -> "Ingresso invalido para este evento"; evento cancelado -> "Evento
  cancelado"; nao confirmado -> "Ingresso nao confirmado"; ja usado -> "Ingresso
  ja utilizado"; senao -> "Entrada liberada" (unico caso que muta, marcando
  `checked_in` dentro de transacao com `FOR UPDATE`, evitando check-in duplo).
- **Painel (R12):** `src/panel/service.js#buildPanel` conta, com `FILTER`,
  Confirmados (inclui os com check-in), Pendentes, Check-ins (confirmados com
  `checked_in`), Vagas disponiveis (R05, cancelado->0), Receita (soma de
  `price_cents` dos confirmados — preco vigente em cada compra) e Estornados.
- A pagina de gestao (F2) renderiza o painel e o campo de check-in; em evento
  cancelado, mostra "Evento cancelado".

## Consome
`event-lifecycle` (F2), `purchase-core`/`seat-accounting`/`ticket-codes` (F3).

## Arquivos
`src/checkin/service.js`, `src/panel/service.js`,
e os blocos de check-in/painel em `src/views/organizer/manage.ejs`.

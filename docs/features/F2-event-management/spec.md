# F2 — Gestao de Eventos · Spec

## Objetivo
Permitir que organizadores criem, editem, publiquem e cancelem eventos, cada um
com pagina de gestao propria, com isolamento entre organizadores.

## Decisoes tecnicas
- `src/events/service.js` concentra o ciclo de vida e as validacoes.
- **R01:** `normalizeAndValidate` valida nome, local, lotacao inteiro >= 1, preco
  > 0 e data no futuro (criar e editar). Preco em reais -> centavos.
- **R02:** evento nasce `draft`; `listPublishedEvents` filtra `published` e nao
  `cancelled` (usado por vitrine e API — provido para F4/F5).
- **R03:** no editar, a nova lotacao e comparada com as vagas ocupadas
  (pending+confirmed); menor e rejeitado. Preco novo nao altera ingressos ja
  vendidos (o preco fica gravado no ingresso — ver F3).
- **R04:** pagina de gestao em `/organizer/events/:id`.
- **R11:** `cancelEvent` roda em transacao: trava o evento (`FOR UPDATE`), marca
  `cancelled`, e chama `applyCancellationToTickets` (costura com F3). So evento
  publicado e nao cancelado pode ser cancelado; depois nao edita nem republica.
- **R13:** `getEventForOrganizer(organizerId, eventId)` so retorna o evento do
  dono; acesso direto de outro organizador cai aqui e nao mostra dado nenhum.
  `requireOrganizer` barra participante/visitante.

## Costura com F3 (E7)
F2 nao sabe como estornar/cancelar ingressos; importa
`applyCancellationToTickets` de F3 e a invoca dentro da transacao de cancelamento.

## Arquivos
`src/events/service.js`, `src/web/organizer-routes.js`,
`src/views/organizer/{list,new,manage,not-found}.ejs`, migration `002_events.sql`.

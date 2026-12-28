# F2 — Gestao de Eventos · Plano

1. Migration `002_events.sql` (tabela events + indice por organizador).
2. `src/events/service.js`: `createEvent`, `getEventForOrganizer`, `getEventById`,
   `updateEvent` (R01/R03), `publishEvent`, `cancelEvent` (R11 + costura F3),
   `listOrganizerEvents`, `listPublishedEvents` (R02), validacao e parse de preco.
3. `src/web/organizer-routes.js` com `requireOrganizer`: lista, novo, criar,
   pagina de gestao (R04/R13), editar, publicar, cancelar.
4. Views organizer: `list`, `new`, `manage`, `not-found`.
5. Integrar o router em `src/app.js` (`/organizer`).
6. Testes de validacao (R01/R03) e de cancelamento (R11).

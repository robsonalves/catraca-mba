# F6 — Check-in & Painel · Plano

1. `src/checkin/service.js`: `performCheckin` com a ordem exata de R10 e
   `CHECKIN_MESSAGES`.
2. `src/panel/service.js`: `buildPanel` com as contagens de R12.
3. Blocos de check-in e painel em `src/views/organizer/manage.ejs`; rota
   `POST /organizer/events/:id/checkin` (em F2 organizer-routes).
4. Testes: ordem das mensagens de check-in (R10); painel com receita por preco
   vigente e um check-in (R12).

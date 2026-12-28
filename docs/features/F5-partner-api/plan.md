# F5 — API de Parceiros · Plano

1. `src/partner/routes.js`: middleware `X-Api-Key`; `GET /events`;
   `POST /events/:id/purchases` (ordem 422->404->409); `GET /tickets/:id`.
2. Montar o router antes das rotas web em `src/app.js` (`/api/partner`).
3. Testes de contrato: 401 sem/invalida chave; 202 pending; ordem dos erros;
   404 inexistente/cancelado; 409 sem vaga; 404 ticket inexistente; shape do
   ticket.

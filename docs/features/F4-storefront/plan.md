# F4 — Vitrine & Meus Ingressos · Plano

1. `src/web/view-helpers.js` (rotulos de status, dinheiro, datas).
2. `src/web/storefront-routes.js`: vitrine, pagina do evento, compra
   (`requireParticipant`), "Meus ingressos".
3. Views: `storefront/index`, `storefront/event`, `storefront/not-found`,
   `participant/my-tickets`.
4. Integrar o router em `src/app.js` (`/`).
5. Validacao manual pelo fluxo: comprar na vitrine e ver confirmar em "Meus
   ingressos"; evento cheio exibe "Ingressos esgotados".

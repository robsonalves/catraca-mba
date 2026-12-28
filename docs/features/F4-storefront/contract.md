# F4 — Vitrine & Meus Ingressos · Contrato

## Pre-requisitos
Ambiente no ar; um evento publicado por F2 com vaga; conta de participante.

## Itens verificaveis

- **C4.1** (R02/cross E3) A vitrine (`GET /`) lista o evento publicado por F2 e
  nao lista rascunho nem cancelado.
- **C4.2** (R06/R09/cross E5) Logado como participante, comprar na pagina do
  evento com cartao `...0001` leva a "Meus ingressos", onde o ingresso aparece
  e fica `confirmado` em ate 5s (recarregando), com evento, status e codigo.
- **C4.3** (R07) Em evento sem vaga, a pagina do evento exibe "Ingressos
  esgotados" no lugar do formulario de compra.
- **C4.4** Visitante (sem login) ve a vitrine, mas a compra exige login de
  participante.

## Mapeamento criterio -> item

| Criterio | Item |
| --- | --- |
| F4.1 (R02) | C4.1 |
| F4.2 (R06/R09) | C4.2 |
| F4.3 (R07) | C4.3 |
| F4.4 (cross E3) | C4.1 |
| F4.5 (cross E5) | C4.2 |

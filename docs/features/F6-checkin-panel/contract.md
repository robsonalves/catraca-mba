# F6 — Check-in & Painel · Contrato

## Pre-requisitos
Ambiente no ar; evento publicado com ingressos confirmados (via F3/F4/F5).

## Itens verificaveis

- **C6.1** (R10) Na pagina de gestao, o check-in retorna a mensagem exata de cada
  situacao, na ordem: codigo inexistente ou de outro evento -> "Ingresso invalido
  para este evento"; ingresso confirmado -> "Entrada liberada"; o mesmo de novo
  -> "Ingresso ja utilizado"; ingresso nao confirmado -> "Ingresso nao
  confirmado"; evento cancelado -> "Evento cancelado".
- **C6.2** (R12) O painel mostra Confirmados, Pendentes, Check-ins, Vagas
  disponiveis, Receita e Estornados coerentes com o estado dos ingressos.
- **C6.3** (R03/R12) A receita usa o preco vigente em cada compra: comprar a R$100,
  mudar o preco para R$150 e comprar de novo resulta em receita R$250 (nao
  recalcula a compra antiga).
- **C6.4** (cross E5/E6) Compras pela API de parceiros (F5) entram nas contagens
  do painel e podem ser usadas no check-in.
- **C6.5** (cross E4) Evento cancelado por F2 reflete no check-in ("Evento
  cancelado") e no painel (Estornados > 0, Vagas disponiveis 0).

## Mapeamento criterio -> item

| Criterio | Item |
| --- | --- |
| F6.1 (R10) | C6.1 |
| F6.2 (R12) | C6.2, C6.3 |
| F6.3 (cross E4) | C6.5 |
| F6.4 (cross E5/E6) | C6.4 |

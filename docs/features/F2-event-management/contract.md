# F2 — Gestao de Eventos · Contrato

## Pre-requisitos
Ambiente no ar (F1); logado como organizador A e B (seed).

## Itens verificaveis

- **C2.1** (R01) Criar evento com data no passado e rejeitado (HTTP 400 na pagina
  de criacao). Lotacao < 1 ou preco <= 0 tambem.
- **C2.2** (R02) Evento recem-criado (rascunho) nao aparece em `GET /api/partner/events`
  nem na vitrine; apos publicar, aparece.
- **C2.3** (R03) Editar reduzindo a lotacao abaixo das vagas ocupadas e rejeitado
  (400); aumentar e aceito (302).
- **C2.4** (R04) Existe `GET /organizer/events/:id` que mostra editar, publicar,
  cancelar, check-in e painel do evento.
- **C2.5** (R11) Cancelar um evento publicado: ele sai da vitrine e da API; nova
  edicao e rejeitada; nao ha botao de republicar.
- **C2.6** (R13) Como organizador B, abrir `/organizer/events/<id de A>` nao exibe
  dado nenhum de A (pagina "nao encontrado"); a lista de B nao mostra o evento de A.
- **C2.7** (cross E1) `GET /organizer` sem sessao de organizador redireciona ao
  login (302).
- **C2.8** (cross E7) Ao cancelar, os ingressos do evento mudam de estado (prova
  conjunta com F3: ver C3.6).

## Mapeamento criterio -> item

| Criterio | Item |
| --- | --- |
| F2.1 (R01) | C2.1 |
| F2.2 (R02) | C2.2 |
| F2.3 (R03) | C2.3 |
| F2.4 (R04) | C2.4 |
| F2.5 (R11) | C2.5 |
| F2.6 (R13) | C2.6 |
| F2.7 (cross E1) | C2.7 |
| F3.8 (cross E7) | C2.8 + C3.6 |

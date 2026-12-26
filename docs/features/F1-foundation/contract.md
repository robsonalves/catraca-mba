# F1 — Fundacao & Harness · Contrato

## Pre-requisitos
Clone limpo; Docker, Git e Node LTS no host. Nenhuma chave real.

## Itens verificaveis

- **C1.1** Em clone limpo, `./scripts/up.sh` conclui e `GET http://localhost:3000/health`
  responde `{"ok":true}` com a seed carregada.
- **C1.2** `./scripts/down.sh`: depois dele, nenhuma porta do produto responde e
  `docker compose ps` nao lista container do projeto rodando. `./scripts/up.sh`
  de novo volta a responder e o login da seed funciona.
- **C1.3** `./scripts/gates.sh` roda lint + migrate + testes e sai 0 (passa na main).
- **C1.4** Login POST `/login` com `orga@catraca.dev`/`orga-pass-123`,
  `orgb@catraca.dev`/`orgb-pass-123` e `participante@catraca.dev`/`part-pass-123`
  responde 302 (sucesso).
- **C1.5** Cadastro POST `/register` (nome, e-mail, senha) cria participante e
  autentica; GET `/organizer` sem sessao de organizador redireciona ao login (302).
- **C1.6** `docker compose config` nao referencia nenhuma chave de pagamento real;
  `GATEWAY_MODE=simulated`.

## Mapeamento criterio -> item

| Criterio (PRD) | Item |
| --- | --- |
| F1.1 | C1.1 |
| F1.2 | C1.2 |
| F1.3 | C1.3 |
| F1.4 | C1.1, C1.4 |
| F1.5 | C1.5 |
| F1.6 | C1.6 |

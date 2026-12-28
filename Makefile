.PHONY: up down gates logs

up:
	./scripts/up.sh

down:
	./scripts/down.sh

gates:
	./scripts/gates.sh

logs:
	docker compose logs -f --tail=100

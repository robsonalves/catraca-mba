-- F3: ingressos e jobs do gateway.
-- price_cents guarda o preco vigente no momento da compra (R03/R12).
-- checked_in e informacao a parte do status (R10/R12).
CREATE TABLE IF NOT EXISTS tickets (
  id            TEXT PRIMARY KEY,
  event_id      TEXT NOT NULL REFERENCES events(id),
  code          TEXT NOT NULL UNIQUE,
  buyer_email   TEXT NOT NULL,
  buyer_user_id TEXT REFERENCES users(id),
  channel       TEXT NOT NULL CHECK (channel IN ('web', 'partner')),
  status        TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'declined', 'cancelled', 'refunded')),
  checked_in    BOOLEAN NOT NULL DEFAULT false,
  price_cents   INTEGER NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Vaga ocupada = pending + confirmed (R05). Indice cobre a contagem de ocupacao.
CREATE INDEX IF NOT EXISTS idx_tickets_event_status ON tickets(event_id, status);

-- Jobs do gateway simulado: a resposta assincrona e materializada aqui e
-- resolvida pelo worker em resolve_at. outcome e pre-calculado na compra.
CREATE TABLE IF NOT EXISTS gateway_jobs (
  id         BIGSERIAL PRIMARY KEY,
  ticket_id  TEXT NOT NULL REFERENCES tickets(id),
  outcome    TEXT NOT NULL CHECK (outcome IN ('approved', 'declined')),
  resolve_at TIMESTAMPTZ NOT NULL,
  processed  BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gateway_jobs_pending ON gateway_jobs(processed, resolve_at);

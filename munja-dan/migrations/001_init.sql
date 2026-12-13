CREATE TABLE IF NOT EXISTS day_snapshots (
  day_key TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS day_snapshots_synced_at_idx ON day_snapshots (synced_at DESC);

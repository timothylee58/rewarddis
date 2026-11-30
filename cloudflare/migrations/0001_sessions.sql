CREATE TABLE IF NOT EXISTS reward_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version >= 1),
  expires_at INTEGER NOT NULL,
  payload TEXT NOT NULL CHECK (json_valid(payload))
);
CREATE INDEX IF NOT EXISTS reward_sessions_expiry ON reward_sessions (expires_at);

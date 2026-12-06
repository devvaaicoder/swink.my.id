-- R2.1 + D-06: Google OAuth accounts, sessions, plan entitlements, and daily AI guide quotas.
-- Note: SQLite/D1 ALTER TABLE adds nullable/defaulted columns cleanly.

ALTER TABLE users ADD COLUMN google_sub TEXT;
ALTER TABLE users ADD COLUMN display_name TEXT;
ALTER TABLE users ADD COLUMN avatar_url TEXT;
ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'free';       -- free | xrv | xlv
ALTER TABLE users ADD COLUMN plan_expires_at TEXT;
ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'creator';    -- creator | admin
ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active';   -- active | suspended

CREATE UNIQUE INDEX users_google_sub_idx ON users(google_sub) WHERE google_sub IS NOT NULL;

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE plan_events (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  from_plan TEXT NOT NULL,
  to_plan TEXT NOT NULL,
  source TEXT NOT NULL,                                               -- manual | payment_webhook | expiry
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Daily AI guide quota counts only (no prompt text or PII stored here).
CREATE TABLE ai_usage (
  user_id INTEGER NOT NULL REFERENCES users(id),
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);

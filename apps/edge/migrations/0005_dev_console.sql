-- Developer console (opsi B: server-side session + role gate + two-step confirm).
--
-- Threat model:
--   * No bearer token is ever handed to the browser: the cookie holds an opaque
--     random token, and only its sha256 lives in D1, so a D1 leak cannot be
--     replayed as a session.
--   * Every mutating action needs a one-time confirm token (preview -> apply),
--     so a single stray POST (or a CSRF replay) cannot change production data.
--   * Every apply is recorded in dev_audit; the table is append-only by policy
--     (no delete path in the Worker).

CREATE TABLE dev_sessions (
  id TEXT PRIMARY KEY,                    -- sha256(cookie token), never the token itself
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL,                     -- per-session CSRF secret, echoed via x-dev-csrf
  ip_hash TEXT,
  ua TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX dev_sessions_expiry_idx ON dev_sessions(expires_at);

-- One-time confirm tokens for the preview -> apply handshake.
CREATE TABLE dev_confirm (
  id TEXT PRIMARY KEY,                    -- sha256(token)
  session_id TEXT NOT NULL,
  action TEXT NOT NULL,
  payload TEXT NOT NULL,                  -- JSON, re-validated on apply
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX dev_confirm_expiry_idx ON dev_confirm(expires_at);

-- Append-only operator audit trail.
CREATE TABLE dev_audit (
  id INTEGER PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT,
  ok INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX dev_audit_time_idx ON dev_audit(created_at);

-- Simple fixed-window rate limiter for login + mutating calls.
CREATE TABLE dev_rate (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0
);

-- Manual site configuration store, editable from the console.
CREATE TABLE site_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by TEXT
);

INSERT OR IGNORE INTO site_config (key, value, updated_by)
VALUES ('site.support_email', 'halo@swink.my.id', 'migration:0005');

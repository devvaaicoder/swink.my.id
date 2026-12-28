-- Atomic provider-call reservation; aggregate daily only, no prompt or PII.
CREATE TABLE IF NOT EXISTS ai_request_budget (
  day TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  calls INTEGER NOT NULL DEFAULT 0 CHECK(calls BETWEEN 0 AND 3),
  PRIMARY KEY(day,user_id)
);

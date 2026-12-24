-- Plan expiry enforcement. D1 is the single source of truth for plan state:
-- the scheduled sweep (every 10 min) downgrades expired paid plans to 'free'.
-- Index makes that sweep a cheap range scan instead of a full users scan.

ALTER TABLE plan_events ADD COLUMN note TEXT;

CREATE INDEX users_plan_expiry_idx ON users(plan_expires_at) WHERE plan_expires_at IS NOT NULL;

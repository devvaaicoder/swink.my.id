-- Phase 1: no destructive changes to any existing user/page/payment/asset row.
-- Each payment review has a one-time server claim. Old proofs/guest orders remain
-- pending until an operator verifies their transaction and the matched Google account.
ALTER TABLE payment_orders ADD COLUMN user_id INTEGER REFERENCES users(id);
ALTER TABLE payment_orders ADD COLUMN proof_sha256 TEXT;
ALTER TABLE payment_orders ADD COLUMN review_token TEXT;
ALTER TABLE payment_orders ADD COLUMN transfer_reference TEXT;
ALTER TABLE payment_orders ADD COLUMN review_from_plan TEXT;
CREATE UNIQUE INDEX payment_orders_proof_hash_idx ON payment_orders(proof_sha256) WHERE proof_sha256 IS NOT NULL;
CREATE UNIQUE INDEX payment_orders_transfer_ref_idx ON payment_orders(transfer_reference) WHERE transfer_reference IS NOT NULL;
ALTER TABLE pages ADD COLUMN publish_nonce TEXT;
CREATE INDEX pages_owner_status_idx ON pages(user_id,status);
CREATE TABLE creator_media (
  r2_key TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  bytes INTEGER NOT NULL CHECK(bytes > 0),
  kind TEXT NOT NULL CHECK(kind IN ('avatar','cover','tile','background')),
  content_type TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('reserved','ready','deleting')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX creator_media_owner_idx ON creator_media(user_id);
CREATE TABLE page_media_refs (
  page_slug TEXT NOT NULL REFERENCES pages(slug),
  r2_key TEXT NOT NULL REFERENCES creator_media(r2_key),
  PRIMARY KEY(page_slug, r2_key)
);
CREATE INDEX page_media_refs_media_idx ON page_media_refs(r2_key);

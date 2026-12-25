-- Manual static-QRIS payment workflow: submit proof, operator confirms, receipt follows.
CREATE TABLE payment_orders (
  id TEXT PRIMARY KEY,
  access_token_hash TEXT NOT NULL,
  email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('xrv', 'xlv')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected')),
  proof_key TEXT NOT NULL,
  proof_content_type TEXT NOT NULL,
  submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT,
  reviewed_by TEXT,
  rejection_reason TEXT,
  receipt_number TEXT UNIQUE
);
CREATE INDEX payment_orders_status_idx ON payment_orders(status, submitted_at);
CREATE INDEX payment_orders_email_idx ON payment_orders(email, submitted_at);

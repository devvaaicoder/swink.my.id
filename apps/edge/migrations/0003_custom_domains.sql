-- Custom domain routing table for swink.xrv & swink.xlv (zero-touch CNAME verification)
CREATE TABLE custom_domains (
  hostname TEXT PRIMARY KEY,
  page_id INTEGER NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  cname_target TEXT NOT NULL DEFAULT 'cname.swink.my.id',
  status TEXT NOT NULL DEFAULT 'pending_dns', -- pending_dns | active | error
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX custom_domains_page_idx ON custom_domains(page_id, status);

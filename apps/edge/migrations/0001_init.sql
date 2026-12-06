CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE pages (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  slug TEXT UNIQUE NOT NULL,
  niche TEXT NOT NULL,
  doc TEXT NOT NULL,                       -- JSON, validated against packages/blocks/page.schema.json
  status TEXT NOT NULL DEFAULT 'draft',    -- draft | published | deleted
  is_indexable INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX pages_sitemap_idx ON pages(is_indexable, status, id);
CREATE TABLE slug_aliases (
  old_slug TEXT PRIMARY KEY,
  page_id INTEGER NOT NULL REFERENCES pages(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE assets (
  id TEXT PRIMARY KEY,
  page_id INTEGER NOT NULL REFERENCES pages(id),
  kind TEXT NOT NULL,                      -- avatar | cover
  r2_key TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  alt TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- Private. Never render, never send to an LLM, never log.
CREATE TABLE fans (
  id INTEGER PRIMARY KEY,
  page_id INTEGER NOT NULL REFERENCES pages(id),
  contact TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- Daily aggregates only. No follower counting.
CREATE TABLE link_clicks (
  page_id INTEGER NOT NULL,
  block_id TEXT NOT NULL,
  day TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (page_id, block_id, day)
);

-- Separate private draft records never participate in public routing or sitemap.
CREATE TABLE creator_drafts (
  user_id INTEGER NOT NULL REFERENCES users(id),
  slug TEXT NOT NULL,
  niche TEXT NOT NULL,
  doc TEXT NOT NULL CHECK(length(CAST(doc AS BLOB)) <= 65536),
  revision TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(user_id,slug)
);
CREATE TABLE creator_draft_media_refs (
  user_id INTEGER NOT NULL,
  slug TEXT NOT NULL,
  r2_key TEXT NOT NULL REFERENCES creator_media(r2_key),
  PRIMARY KEY(user_id,slug,r2_key),
  FOREIGN KEY(user_id,slug) REFERENCES creator_drafts(user_id,slug) ON DELETE CASCADE
);
CREATE INDEX creator_draft_media_refs_key ON creator_draft_media_refs(r2_key);

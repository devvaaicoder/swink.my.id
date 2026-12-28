-- Existing image rows remain ordinary, with no bound niche.
ALTER TABLE creator_media ADD COLUMN bound_slug TEXT;
ALTER TABLE creator_media ADD COLUMN bound_niche TEXT;
ALTER TABLE creator_media ADD COLUMN stream_kind TEXT;
CREATE INDEX creator_media_owner_niche_idx ON creator_media(user_id,bound_niche);

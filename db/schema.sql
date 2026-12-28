-- Cloudflare D1 schema for CS Atlas global article likes.
-- Each (slug, voter_hash) pair can exist at most once

CREATE TABLE IF NOT EXISTS article_likes (
  slug TEXT NOT NULL,
  voter_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (slug, voter_hash)
);

CREATE INDEX IF NOT EXISTS idx_article_likes_voter
  ON article_likes (voter_hash);

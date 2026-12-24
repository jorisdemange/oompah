ALTER TABLE songs ADD COLUMN views INTEGER NOT NULL DEFAULT 0; -- browsers that opened the link, ever
-- who has the song open right now: a random number per visit, forgotten when the visit ends
CREATE TABLE live (
  id TEXT NOT NULL,
  visit TEXT NOT NULL,
  seen INTEGER NOT NULL,    -- ms
  PRIMARY KEY (id, visit)
) WITHOUT ROWID;

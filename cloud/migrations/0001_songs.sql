CREATE TABLE songs (
  id TEXT PRIMARY KEY,
  data BLOB NOT NULL,       -- the song, locked in the browser
  owner TEXT NOT NULL,      -- SHA-256 of the update key
  expires INTEGER NOT NULL  -- ms
);
CREATE INDEX songs_expires ON songs (expires);

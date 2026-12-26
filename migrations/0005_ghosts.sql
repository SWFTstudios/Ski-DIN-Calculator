-- Lines shared as ghosts. The files are in the laps-clips bucket under ghosts/. Nobody's account is noted: whoever holds the link can open one,
-- and only the device that shared it holds the key that takes it back.
CREATE TABLE ghosts (id TEXT PRIMARY KEY, key_hash TEXT NOT NULL, size INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE INDEX ghosts_at ON ghosts(at);

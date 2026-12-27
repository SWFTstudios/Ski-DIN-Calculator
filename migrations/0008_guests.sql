-- Riding styles sent to friends (src/guests.js): a name, a look and the numbers of style.js, never a height, a weight or an account. Whoever holds the link
-- can open one, and only the device that sent it holds the key that changes it or takes it back. Gone 90 days after its rider last played.
CREATE TABLE guests (id TEXT PRIMARY KEY, key_hash TEXT NOT NULL, card TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX guests_at ON guests(at);

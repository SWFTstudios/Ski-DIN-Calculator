-- Friends and the clips they show each other (src/pals.js, docs/friends.md). Both sides have to say yes.
CREATE TABLE friend_codes (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, code TEXT NOT NULL UNIQUE, at INTEGER NOT NULL);
CREATE TABLE friends (
  id TEXT PRIMARY KEY, asker TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, asked TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  yes INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL
);
CREATE UNIQUE INDEX friends_pair ON friends(MIN(asker, asked), MAX(asker, asked)); -- one row for two people, whoever asked
CREATE INDEX friends_asker ON friends(asker);
CREATE INDEX friends_asked ON friends(asked);
ALTER TABLE clips ADD COLUMN pals INTEGER NOT NULL DEFAULT 0; -- when it was shown to friends, 0: it isn't
CREATE TABLE cheers (clip_id TEXT NOT NULL REFERENCES clips(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (clip_id, user_id));
CREATE INDEX cheers_user ON cheers(user_id);

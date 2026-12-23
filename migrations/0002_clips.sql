CREATE TABLE clips (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trick TEXT NOT NULL, kind TEXT NOT NULL, type TEXT NOT NULL, size INTEGER NOT NULL, at INTEGER NOT NULL,
  shown INTEGER NOT NULL DEFAULT 0, -- only seen by others when this is 1 and the profile is public
  thumb INTEGER NOT NULL DEFAULT 0, ready INTEGER NOT NULL DEFAULT 0, upload TEXT, started INTEGER NOT NULL
);
CREATE INDEX clips_user ON clips(user_id);
CREATE TABLE clip_parts (clip_id TEXT NOT NULL REFERENCES clips(id) ON DELETE CASCADE, n INTEGER NOT NULL, etag TEXT NOT NULL, PRIMARY KEY (clip_id, n));

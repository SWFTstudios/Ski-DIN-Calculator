ALTER TABLE users ADD COLUMN role TEXT;                     -- 'owner' can review reports
ALTER TABLE users ADD COLUMN held INTEGER NOT NULL DEFAULT 0; -- 1: nothing of theirs is public until the owner lifts it
ALTER TABLE clips ADD COLUMN removed INTEGER NOT NULL DEFAULT 0; -- 1: taken down, 2: hidden until reviewed
ALTER TABLE clips ADD COLUMN cleared INTEGER NOT NULL DEFAULT 0; -- 1: the owner checked it, so reports no longer hide it by themselves
CREATE TABLE reports (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, clip_id TEXT, reporter TEXT, reason TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
  at INTEGER NOT NULL, open INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX reports_open ON reports(open, user_id);
CREATE UNIQUE INDEX reports_once ON reports(reporter, user_id, COALESCE(clip_id, '')) WHERE open = 1 AND reporter IS NOT NULL;
CREATE TABLE blocks (id TEXT PRIMARY KEY, blocker TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, blocked TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, at INTEGER NOT NULL, UNIQUE (blocker, blocked));
CREATE INDEX blocks_blocked ON blocks(blocked);
CREATE TABLE mod_log (at INTEGER NOT NULL, owner TEXT NOT NULL, action TEXT NOT NULL, user_id TEXT NOT NULL, clip_id TEXT);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

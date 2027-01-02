-- The gallery of worlds players built. A world is only text: `run` holds all of it (public/realm.js). 0006 belongs to SWFT SNOW Pro.
CREATE TABLE worlds (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, run TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  state INTEGER NOT NULL DEFAULT 0,   -- 0: waiting for the owner, 1: in the gallery, 2: refused or taken down, 3: hidden until the owner looks, 4: taken back by its builder with a report still open
  cleared INTEGER NOT NULL DEFAULT 0, -- 1: the owner checked it after a report, so reports no longer hide it by themselves
  rides INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, shown_at INTEGER
);
CREATE INDEX worlds_state ON worlds(state, shown_at);
CREATE INDEX worlds_user ON worlds(user_id);
CREATE TABLE world_reports (
  id TEXT PRIMARY KEY, world_id TEXT NOT NULL REFERENCES worlds(id) ON DELETE CASCADE, reporter TEXT REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, open INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX world_reports_open ON world_reports(open, world_id);
CREATE UNIQUE INDEX world_reports_once ON world_reports(reporter, world_id) WHERE open = 1 AND reporter IS NOT NULL;

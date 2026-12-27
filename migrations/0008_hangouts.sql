-- Riding together on a world from the gallery, and the best times on its routes. `route` is the number of the route in the world (0 for a park).
-- How many riders each live room holds right now. No one is named here. Rows go when a room empties.
CREATE TABLE world_rooms (
  world_id TEXT NOT NULL REFERENCES worlds(id) ON DELETE CASCADE, room INTEGER NOT NULL, riders INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (world_id, room)
);
-- One best time for each account on each route. `line` is the run itself (public/ghostline.js), for others to race against. It goes with the account or the world.
CREATE TABLE world_times (
  id TEXT PRIMARY KEY, world_id TEXT NOT NULL REFERENCES worlds(id) ON DELETE CASCADE, route INTEGER NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ms INTEGER NOT NULL, line BLOB NOT NULL, at INTEGER NOT NULL, UNIQUE (world_id, route, user_id)
);
CREATE INDEX world_times_best ON world_times(world_id, route, ms);

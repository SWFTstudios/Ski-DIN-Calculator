# Made-up mountains

There are five: Leviathan Peak (the bones of a giant), Cinderhead (a volcano), Tilt (a pinball table at night), Low Moon (low gravity) and Sugarfall (sweets). Each is made in code when you pick it. Nothing is downloaded, and no real place or other game's layout is copied.

- `public/peaks.js`: the ground, the ways down, the kickers (`KICKERS`), the long rails, the rings and where the scenery stands. Everything is placed by "lip": a flat shelf and then a steep face, eight times over.
- `public/worlds.js`: the plans of the other four: their tracks, and where every feature and piece of scenery goes. `peaks.js` builds any of them with the same tools (`kick`, `rail`, `pad`, `pane`).
- `public/peaksview.js`: how the scenery looks. `public/worldsview.js` draws what only the other four have, and colours their snow (`skin`).
- `public/course.js`: `PEAKS` lists the mountains and `TRAIL.levroam`, `cinroam`, `tiltroam`, `moonroam` and `sugroam` hold the settings. `float` is how much of real gravity pulls on you in the air, and `cushion` is how much softer landings are. Real mountains leave both at 1.
- `public/roam.js` turns it into a course you can ride anywhere on, the same way as a real resort.

A rail with `flow` follows the snow in one long smooth curve. `rise` lifts its middle, `out` its end, and `sway` and `waves` bend it from side to side.

## Things that throw you, and things to smash

- Pads (`course.pads`) throw you up or push you on: `vent`, `jet`, `lava`, `bumper` (also gumdrops), `jelly`, `boost`, `cannon`. `wonders()` in `freeride.js` does it. They never turn you: nothing in this game may steer the player.
- Panes (`course.panes`) break when you go through them, pay points once and stand again after seven seconds: `glass`, `target`, `solar`, `wafer`. `smash()` does it.
- Both count `hits`, which is how the picture knows when to wobble, smoke or shatter.
- Rails can be dressed with `glass`, `ember`, `wire`, `cane`, `choc` or `hull` (a rocket).
- The light is `ember`, `space` or `candy` in `weather.js`. `soil` is the colour of the valley, and `odd` says there is no forest in it (1), no cloud either (2), or lava (3).

To change something, edit the plan in `peaks.js` or `worlds.js` and run `node --test test/peaks.test.mjs`. It rides every giant jump, every long rail and everything that throws you, on skis and on a board, and checks that no scenery stands in the way.

Players can build mountains of their own with the same tools: see [building-worlds.md](building-worlds.md).

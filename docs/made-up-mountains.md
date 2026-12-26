# Made-up mountains

Leviathan Peak is made in code when you pick it. Nothing is downloaded, and no real place or other game's layout is copied.

- `public/peaks.js`: the ground, the ways down, the kickers (`KICKERS`), the long rails, the rings and where the scenery stands. Everything is placed by "lip": a flat shelf and then a steep face, eight times over.
- `public/peaksview.js`: how the scenery looks.
- `public/course.js`: `PEAKS` lists the mountains and `TRAIL.levroam` holds the settings. `float` is how much of real gravity pulls on you in the air, and `cushion` is how much softer landings are. Real mountains leave both at 1.
- `public/roam.js` turns it into a course you can ride anywhere on, the same way as a real resort.

A rail with `flow` follows the snow in one long smooth curve. `rise` lifts its middle, `out` its end, and `sway` and `waves` bend it from side to side.

To change something, edit `plan()` in `peaks.js` and run `node --test test/peaks.test.mjs`. It rides every giant jump and every long rail, and checks that no scenery stands in the way.

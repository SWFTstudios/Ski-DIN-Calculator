# Made-up mountains

There are seven: The Mall (closing time in a giant mall, with a wing that was shut years ago and back rooms behind its walls), The Toy Store (you are toy size in Santa's store), Leviathan Peak (the bones of a giant), Cinderhead (a volcano), Tilt (a pinball table at night), Low Moon (low gravity) and Sugarfall (sweets). Each is made in code when you pick it. Nothing is downloaded, and no real place or other game's layout is copied.

- `public/leviathan.js` and `public/level.js`: Leviathan Peak, the first one built by the design rules below. `leviathan.js` is the plan and `level.js` builds any plan like it. Start here for a new world.
- `public/mall.js` and `public/mallview.js`: The Mall, seven floors with a steep escalator slope between each. `roomAt(s, x)` also knows the closed wing (left side) and the back rooms (yellow corridors behind walls you break). Its light is `mall` in `weather.js`, `odd` 5 for the shop windows and glass roof in the distance.
- `public/stock.js`: fills a world so nowhere is bare (piles, the crowd along the runs, formations on them, strings, signs, side walls). The Toy Store and the mall both use it.
- `lights` and `dark` in a plan: every lamp `{s, x, up, colour, power, reach, kind}` and every dim place `{s0, s1, x0, x1, level}`. They reach the course as `course.lights` and `course.dark`, for whoever draws light and shade. `up` is metres above the ground, `level` 0 is black.
- `public/toybox.js` and `public/toyview.js`: The Toy Store, on the same builder. `toybox.js` is the plan with its seven departments (`ROOMS`), `toyview.js` draws the toys, shelves, train and coloured floors (`floor`). Its light is `toys` in `weather.js`, and `odd` 4 there makes `mountain.js` draw shelves and a painted ceiling where the far mountains would be.
- `public/peaks.js`: the older way, still used by the other four. The ground, the ways down, the kickers (`KICKERS`), the long rails, the rings and where the scenery stands. Everything is placed by "lip": a flat shelf and then a steep face, eight times over.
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

To change something, edit the plan in `leviathan.js` or `worlds.js` and run `node --test test/peaks.test.mjs`. It rides every giant jump, every long rail and everything that throws you, on skis and on a board, and checks that no scenery stands in the way.

## Leviathan Peak's plan, and how to write another

`level(W)` takes one plan: `long` (metres down the hill), `hill` (`[s, degrees]`, how steep it is), `ways`, `lifts`, `homes` (where the villages stand: `[name, s, x, way]`) and `plan(tools)`, which sets out the features.

- A way is a list of `knots`: `[s, x, {w, l, r}]`. It is a smooth line through them, `w` wide, with walls `l` and `r` high on each side (a minus is a drop). Bends are banked for you. A way with `course` and `peak` is a course (`race`, `slope`, `pipe`, `air`, `wild`). A way without a title is a hidden shortcut.
- The tools place things by way and by metres down the hill: `kick(way, s, size)`, `rail(way, s, length)` follows the bends, `span(a, b)` is straight steel across a gap, `pipe(way, s, length)`, `pad`, `pane`. `XXL` is the biggest kicker.
- A `closed` pane is a "trail closed" barrier you break to get into a shortcut. A `board` is the sign at a fork.
- The land comes back with `courses`: for each one its `id`, `title`, `course`, `peak`, `start`, `finish` and `checks` along it, for anything that runs an event there. `events` in `TRAIL.levroam` lists the races on offer.
- Slopestyle, superpipe and big air follow one another down one side of each peak, so you can ride all three without a lift. The race is in the middle and the wild side opposite.
- Keep each end of a way within about 240 m of the next station, lift towers off the ways, and rails off bends that turn more than 60 degrees. The tests catch all three. Lifts are ridden too: end each within sight of the trail starts at the top, more than 122 m from the edge of the map, and let its seats clear the snow (`test/rideup.test.mjs`).

## Design rules: how to build a mountain that rides like an SSX 3 one

Elombe asked for made-up mountains "like actual SSX3". These rules are what we took from how SSX 3 is put together, in our own words. We copy how it is
built, never what it looks like: no names, course layouts, art or brands from it may appear in SWFT SNOW.

What it does, and where that comes from:

- **One mountain, three peaks, joined up.** You can ride from the top of the third peak to the bottom of the first without a loading screen ([Wikipedia](https://en.wikipedia.org/wiki/SSX_3)). Its makers found that players set down on an open mountain with no guidance got lost, and learned to start them near a station and always show where they are ([GameSpot postmortem](https://www.gamespot.com/articles/ssx-3-postmortem/1100-6085212/)).
- **Each peak has the same five kinds of place**: races, a slopestyle, a superpipe, a big air and a backcountry run, joined by stretches of plain mountain ([SSX wiki](https://ssx.fandom.com/wiki/SSX_3)).
- **A race lasts about 2:45 to 3:05** for a good rider, and the whole mountain about 25 minutes ([gondee's guide](https://gamefaqs.gamespot.com/ps2/914646-ssx-3/faqs/26460)). No source gives metres. At our 20 to 25 m/s that is about 3.5 to 4 km, which is our estimate.
- **Shortcuts are real and hidden.** One guide places them at about 41, 50, 60, 66 and 75 percent of a course: a rail over a bend, a narrow ramp, a leap across to the track below, or a sign you break through. A few look like shortcuts and cost you time ([Freeola walkthrough](https://walkthrough.freeola.com/game/5246/ps2/ssx-3.html), [gondee's guide](https://gamefaqs.gamespot.com/ps2/914646-ssx-3/faqs/26460)).

The rules for ours:

1. **One mountain, not a list of tracks.** Two or three peaks stacked down one hill, with a station between them. Every way off a peak ends at the next station.
2. **Five kinds of course on each peak**: `race`, `slope`, `pipe`, `air`, `wild`. The race, the slopestyle and the wild side leave the same station, so you choose at the top. The superpipe and the big air come after the slopestyle.
3. **A course is a string of rooms.** 8 to 10 sections of 250 to 500 m, each with its own shape, one landmark you could name to a friend, and one main thing to do. Change the shape every time: wide bowl, tight canyon, banked S, cliff edge, forest, tunnel of bones, village street.
4. **Wide, then narrow, then wide.** Open sections (50 to 70 m) let you choose a line. Narrow ones (18 to 26 m) make you feel fast. Never two narrow ones in a row.
5. **It bends all the time.** Swing up to 45 degrees across the hill, with the snow banked up on the outside of the bend. A straight is only for a jump and its landing.
6. **There is never one line.** Every section has at least two: a safe floor and something faster or richer beside it. A race forks and joins again two or three times, around something big enough that you can't see the other side.
7. **Four or five shortcuts in a race**, from about 40 percent on. Each has a door (a rail, a narrow ramp, a leap over the bend, something to smash) and saves 2 to 5 seconds. One of them is a trap that is fun and slower.
8. **Features feed each other.** A rail ends where a kicker starts, and a landing points at the next rail. Leave 2 to 3 seconds between them, which is 45 to 70 m at 22 m/s.
9. **Size to speed.** At 20 to 25 m/s: small 15 m, medium 25 m, large 45 m, monster 70 m and more. The hill always falls away under a landing. Rails are 60 to 250 m.
10. **Slopestyle is wide and shows you everything**: three lanes side by side, rail to rail to jump, and one last big jump in front of the crowd. **Big air** is one or two monsters and nothing else. **Superpipe** is one straight pipe with somewhere to go at the end. **Backcountry** has no set way down, deep snow, cliffs, and gullies that meet again.
11. **It gets harder upwards.** The bottom peak is wide and kind, and the top one is narrow, steep and wild. Every peak still has one easy way down.
12. **You always know where you are.** A gate with the name at every start, signs at every fork, a landmark in sight from far away, and a village at the bottom.
13. **Nothing steers you.** Banks, walls and pads may hold you up or throw you on. They never turn you.

Players can build mountains of their own with the same tools: see [building-worlds.md](building-worlds.md).

## Keep it full

Elombe, 27 December 2026: the first five worlds are too dark and look barren; new ones should be bright, funny and different from each other. So, for every new world:

- Something new every 300 to 600 metres: another department, with its own floor, colours and toys.
- At least twelve things within 60 metres of you, all the way down every run. `test/peaks.test.mjs` checks this for The Toy Store and The Mall.
- Three sizes at once: things as big as houses between the runs, things as big as you along the edges, and small ones out on the run itself.
- The small ones are soft (`crowd`): they hop as you come, fly when you ride into them, and stand up again after nine seconds. They never slow or turn you.
- Something moves in every view: a train over the runs, toy planes, a bear that waves.
- No sky at the end of the world. Close it in with walls that belong to the place.
- Anything solid is put down by a tool that keeps it off the runs (`big`, `clear`), and sign posts too: test riders ran into both before that.

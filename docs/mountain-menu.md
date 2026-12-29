# The mountain menu

Pause, Mountain. Cards of every place, and behind each card a map. Tap a spot on the map and you start there.

| File | What it does |
| --- | --- |
| `public/places.js` | Which cards there are, on which shelf, and their words |
| `public/picker.js`, `picker.css` | Draws the cards, the maps and the strips |
| `public/relief.js` | Turns a spot in a picture into a spot on the mountain, and back |
| `public/relief/` | The pictures: `<id>-card.webp` for a card, `<id>.webp` and `<id>.js` for a map |
| `tools/relief.mjs`, `reliefs.json` | Paints a mountain from its real ground |
| `tools/shots.mjs` | Photographs a single run in the game for its card |
| `public/waypoint.js` | The way from where you are to your waypoint |

The small round map on the ride screen opens the same map big, for the mountain you are on (the `map` page of `MENU` in hub.js). A tap there sets a waypoint first and drops you in second. `public/minimap.js` then shows it on the small map and as a sign over the spot. When the spot is above you, the sign leads to a lift. A waypoint only points: it never steers the rider or the camera. A run without a trail map gets a plain one from `runMap`.

## Add a tile to the pause menu

The menu is for everybody, also for a small child or somebody who never plays: at most eight tiles at first sight, a drawing (`ICONS`) and plain upright words on each, the same order in every orientation.

`FRONT` in `public/pausedeck.js` lists the tiles of the single player menu and of the multiplayer menu, most important first. `bento` turns the order into sizes: one big, two beside it, up to four in a row, then the bar More. Keep `FRONT` at eight and put a new tile in `MORE`, which More opens. A page in no list is still reached through its section (`DOORS` in hub.js), where the first page is the big tile. Give a new page a drawing in `ICONS`; without one it gets its section's.

## Add a mountain, real or made up

1. Put it in `MOUNTAINS` in `course.js`. It has a card from then on. `made:true` puts it on the shelf "Made-up worlds".
2. Give it words in `NOTES` in `places.js`: `{say:'One short line.'}`.
3. Add it to `tools/reliefs.json` and run `node tools/relief.mjs <id>`. That makes its card and its map in about 20 seconds. `look` is one of day, morning, evening, dusk, storm or night, and `colors` changes single colours. `face` is the direction the camera looks, in degrees, and `tilt` how far down. `size` is the width and height of the map picture, for a long, narrow place. `photo` leaves the card to `tools/shots.mjs`, which takes it in the game: the made-up worlds do that. Run `shots.mjs` first, then `relief.mjs`.

Without step 3 the card is plain and the old flat trail map opens, so nothing breaks. A mountain needs trails that `loadMap` in `trailmap.js` can read, and a free roam run for "tap anywhere". Without free roam you start on a trail.

## Add a single run: a park, a pipe, the city

1. A run in `RUNS` that is on no mountain has a card by itself, under "Parks and single runs". Its map is a strip with everything built on it.
2. Give it words in `NOTES`. `shelf` moves it: `foundry:{shelf:'city',name:'Foundry Hill',place:'City streets',say:'…'}`.
3. Add it to `SHOTS` in `tools/shots.mjs`, run `node tools/shots.mjs <run>` and `node tools/relief.mjs --list`, and add its id to `PICTURED` in `places.js`.

A run with places worth starting at that aren't jumps or rails, such as a chute, lists them in `SPOTS` in `places.js`.

## Sorting, ranges and peaks

`public/ranges.js` has the sliders and the sorting. What can be sorted by is listed at the top of `picker.js`: `CARDS` for places, `LINES` for trails. The size of each place is measured by `node tools/relief.mjs --list`, so run that after adding one. Peaks are the sides on a mountain's trail map (`side` on each trail); each gets a sign at its highest trail. One side means no signs.

## Contests

- A card: `LINKS.push({id:'contest',shelf:'contests',name:'Contests',place:'…',say:'…',link:'#contest'})` in `places.js`. For a picture, put `<name>-card.webp` in `public/relief/`, run `node tools/relief.mjs --list` and set `pic:'relief/<name>-card.webp'`.
- Flags on the maps: give `makePicker` in `hub.js` an `events` function that lists the contests on a mountain, `[{id, title, run, from}]`, or `trail` (the trail's name) in place of `run`. Tapping a flag offers "Enter", which opens `#contest-<id>`.

## Worlds built by players

Any run in `W.runs()` whose name starts with `own` stands on the shelf "Built by riders". A park (`own1`) opens as a strip. A world (`own2`) is a whole mountain, so it opens as a trail map you tap, drawn from its plan, and its card is the drawing that `art` in `realmbuilder.js` makes. The cards "Rider worlds" and "Build a world" are entries in `LINKS` with `page`, the menu page they open. Look runs up with `wayOf(name)`, never `RUNS[name]`.

Worlds and courses kept from the gallery stand on the shelf "Your library", which comes from `mylibrary.js`.

Every new file in `public/` also has to be in `src/worker.js`. The tools do that for the pictures, through `src/reliefs.js`.

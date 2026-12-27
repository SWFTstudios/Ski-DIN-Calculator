# Where the sounds in public/foley.mp3 come from

- `raw/` holds 47 short recordings from **Impact Sounds** by Kenney (kenney.nl/assets/impact-sounds): footsteps on snow, wood and concrete, and knocks on metal, sheet metal, planks, wood and tin. Licence: Creative Commons Zero (CC0 1.0), so they may be used in a game that is sold, with no credit needed. They came through the npm package `game-sound-effects` 0.2.6, which repeats that licence and had cut the silence off and evened the loudness.
- Everything else is worked out in `make.py` and has no owner but us: the grain of the snow, the ring of each rail, all sliding, and the wind and the town.

`python3 tools/foley/make.py` makes `public/foley.mp3` and `public/foleymap.js` again. `node tools/foley/listen.mjs <folder> <out>` records the game's own mixing desk, to compare two versions.

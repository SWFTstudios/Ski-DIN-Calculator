# Where the sounds in public/foley.mp3 come from

- `raw/` holds recordings from **Impact Sounds** by Kenney (kenney.nl/assets/impact-sounds): footsteps on snow, wood and concrete, grass, and knocks on metal, sheet metal, planks, wood and tin. Licence: Creative Commons Zero (CC0 1.0), so they may be used in a game that is sold, with no credit needed. They came through the npm package `game-sound-effects` 0.2.6, which repeats that licence and had cut the silence off and evened the loudness.
- Two walks on snow, both of which must be credited (the Sound page in the menu does that) and both free to use in a game that is sold:
  - `walk_beck.mp3`: "Walking through snow" by Lukas Beck, CC BY 4.0, commons.wikimedia.org/wiki/File:Walking_through_snow.mp3
  - `walk_spanac.opus`: "Crunchy Snow Walking Sound Effect" by Free Sounds Library (Spanac), CC BY 3.0, commons.wikimedia.org/wiki/File:Crunchy_Snow_Walking_Sound_Effect_-_Human_Sounds.opus
  - Changed: wind and hiss taken out, cut into single steps, filtered and mixed with sounds of our own.
- `creak1` and `creak2` are from Kenney's RPG Audio, also CC0.
- Everything else is worked out in `make.py` and has no owner but us: the slips and cracks of the snow, water, ice, the shell of the boots, the ring of each rail, all sliding, and the wind and the town.

`python3 tools/foley/make.py` makes `public/foley.mp3` and `public/foleymap.js` again. `node tools/foley/listen.mjs <folder> <out>` records the game's own mixing desk, to compare two versions.

## Steps

Every ground has a `heel_` and a `toe_`, because a ski boot is stiff and lands twice. `footfalls(p)` in `public/onfoot.js` says when, `underfoot` says on what, and `stepOn` in `public/foley.js` picks the sound:
groomed, powder, crud, crust, ice, slush, water, grass, wood, concrete, stone, plastic and metal. In the game, crust lies in patches on open ungroomed snow, slush freezes to ice at night, grass is where the game draws it,
and water is the melted ring round a fire, since there are no puddles or streams yet.

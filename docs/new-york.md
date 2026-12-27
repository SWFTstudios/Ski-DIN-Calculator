# New York, snowed in

A dream of New York under snow where you ride the streets, straight through buildings, down a car park and into the park. Link: `/play?park=newyork#ride`. Run id `newyork`.
It is made up from top to bottom: no real building, shop, person or logo.

This is the first stretch, 617 metres and 60 metres of drop: a square, one avenue, **The Paper Tower** (in at a broken window, down the grand stairs or the 52 fire stairs, out of the lobby), a **five-storey car park** (down the ramps or off the open edges), then the **park** with a terrace, a stone bridge and a frozen pond.

## Files

- `public/newyork.js`: the layout in numbers (`PLAN`) and the ground (`streets()`). The avenue is on your right (`x < WALL`), the buildings on your left.
- `public/rooms.js`: the rooms. Each is a function of a place and some sizes: `office`, `hallStairs`, `stairwell`, `lobby`, `carPark`, `bridge`, `shed`, and `overStairs` for a rail or ledge down any stairs. It gives back `lanes` (where the floor is), `flights` (steps), `features` (what you ride), `solids` (walls, columns, ceilings), `lights`, `gaps` (holes in a side wall you can ride through), and how `long` it is and how far it goes down (`drop`).
- `public/roomsview.js`: what those look like. `public/newyorkview.js`: everything outside, and what is lying about inside.

## How it works

- There is one height of snow for every place on the map, so floors never lie over each other. A storey further down is further down the hill, and the ceiling over it is a box.
- `boxed(solids)` answers what is in the way (`block`), where the ceiling is (`roof`), whether a place is inside something (`inside`), and what is near (`near`). A box that starts less than 1.5 m above the snow stands in your way. A higher one is a ceiling, and your head stops at it.
- `clipBoxes` keeps the camera on your side of walls and under ceilings. Snow does not fall under a roof.
- Handrails are too high to hop on from flat snow, so `lipsFor` puts a small snow lip in front of each.
- After a fall your body stops at walls too (`bodies` in `urban.js`).

## Changing it

1. Change `lay()` in `newyork.js`. Rooms follow each other: add up `long` and `drop`.
2. `node --test test/newyork.test.mjs` rides the avenue, the tower, the fire stairs, every hole in a wall and every rail.
3. If the length or the drop changes, change `newyork` in `SIZES` in `public/painted.js`. New card picture: `node tools/shots.mjs newyork`.

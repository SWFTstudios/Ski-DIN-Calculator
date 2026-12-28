# New York, snowed in

A dream of New York under snow where you ride the streets, straight through buildings, down a car park and into the park. Link: `/play?park=newyork#ride`. Run id `newyork`.
It is made up from top to bottom: no real building, shop, person or logo.

It is 617 metres long, 136 wide and drops 60, and there is no set way through it. Five ways lie side by side, and every crossing joins them all, so you choose again each time. From your right to your left:

| Way | What is there |
| --- | --- |
| Plaza, then the subway | three sets of stairs with ledges and rails, then down to a platform with a train to slide |
| The avenue | cars, bus stop, street works |
| The Paper Tower, then the car park | in at a broken window and down the grand stairs or the 52 fire stairs, then five storeys by ramp or off the open edges |
| Stoop Street | porches, rows of parked cars, a bus stop |
| Bus depot, then the hidden park | buses to slide, then a way up behind a hoarding to a park on the roofs |

The square at the top and the park at the bottom (terrace, stone bridge, trees, two lawns) go right across.

## Files

- `public/newyork.js`: the layout in numbers (`PLAN`) and the ground (`streets()`). `HALF`, `WEST`, `WALL`, `EAST` and `BACK` are the lines between the five ways. It also places the lamps, traffic lights, houses and huts, because you can run into them.
- `public/rooms.js`: the rooms. Each is a function of a place and some sizes: `office`, `hallStairs`, `stairwell`, `lobby`, `carPark`, `station`, `roofs`, `bridge`, `shed`, and `overStairs` for a rail or ledge down any stairs. It gives back `lanes` (where the floor is), `flights` (steps), `features` (what you ride), `solids` (walls, columns, ceilings), `lights`, `gaps` (holes in a side wall you can ride through), and how `long` it is and how far it goes down (`drop`).
- `public/roomsview.js`: what those look like. `public/newyorkview.js`: everything outside, and what is lying about inside.

## How it works

- There is one height of snow for every place on the map, so floors never lie over each other. A storey further down is further down the hill, and the ceiling over it is a box.
- `boxed(solids)` answers what is in the way (`block`), where the ceiling is (`roof`), whether a place is inside something (`inside`), and what is near (`near`). A box that starts less than 1.5 m above the snow stands in your way. A higher one is a ceiling, and your head stops at it.
- `clipBoxes` keeps the camera on your side of walls and under ceilings. Snow does not fall under a roof.
- Handrails are too high to hop on from flat snow, so `lipsFor` puts a small snow lip in front of each.
- Tall things are ridden from a `bank`: snow piled up behind them that ends .8 m short, a hand above the roof (`bus`, `shelter` in `urban.js`). Cars, trains and porches have a snow ramp straight onto them. A full pop on flat snow gives .55 to .7 m, so anything you should hop onto without snow stays under .45 m.
- With help on, `settingUp` in `freeride.js` keeps enough speed for the climb up a bank.
- A solid with the look `none` is drawn by `newyorkview.js`, not by `roomsview.js`.
- After a fall your body stops at walls too (`bodies` in `urban.js`).

## Changing it

1. Change `lay()` in `newyork.js`. Rooms follow each other: add up `long` and `drop`.
2. `node --test test/newyork.test.mjs` rides all five ways, the fire stairs, every hole in a wall and every rail, and checks which things take you without a pop.
3. If the length or the drop changes, change `newyork` in `SIZES` in `public/painted.js`. New card picture: `node tools/shots.mjs newyork`.

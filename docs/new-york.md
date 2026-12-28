# New York, snowed in

A dream of New York under snow where you ride the streets, straight through buildings, down a car park and into the park. Link: `/play?park=newyork#ride`. Run id `newyork`.
It is made up from top to bottom: no real building, shop, person or logo.

It is 617 metres long, 136 wide and drops 66, and there is no set way through it. Five ways lie side by side, and every crossing joins them all, so you choose again each time. From your right to your left:

| Way | What is there |
| --- | --- |
| Plaza, then the subway | three sets of stairs with ledges and rails, then down to a platform with a train to slide |
| The avenue | cars, bus stop, street works |
| The Paper Tower, then the car park | in at a broken window and down the grand stairs or the 52 fire stairs, then five storeys by ramp or off the open edges |
| Stoop Street | porches, rows of parked cars, a bus stop |
| Bus depot, then the hidden park | buses to slide, then a way up behind a hoarding to a park on the roofs |

The square at the top and the park at the bottom (terrace, stone bridge, trees, two lawns) go right across. Houses stand in both, and in the plaza, the depot and the crossings (`blocks`), close enough together to make streets. People watch from behind walls of shovelled snow (`pens`), wait at the huts (`queues`) and stand on the fire escapes.

## Files

- `public/newyork.js`: the layout in numbers (`PLAN`) and the ground (`streets()`). `HALF`, `WEST`, `WALL`, `EAST` and `BACK` are the lines between the five ways. It also places the lamps, traffic lights, houses and huts, because you can run into them.
- `public/rooms.js`: the rooms. Each is a function of a place and some sizes: `office`, `hallStairs`, `stairwell`, `lobby`, `carPark`, `station`, `roofs`, `bridge`, `shed`, and `overStairs` for a rail or ledge down any stairs. It gives back `lanes` (where the floor is), `flights` (steps), `features` (what you ride), `solids` (walls, columns, ceilings), `lights`, `gaps` (holes in a side wall you can ride through), and how `long` it is and how far it goes down (`drop`).
- `public/roomsview.js`: what those look like. `public/newyorkview.js`: everything outside, and what is lying about inside.

## How it works

- There is one height of snow for every place on the map, so floors never lie over each other. A storey further down is further down the hill, and the ceiling over it is a box.
- `boxed(solids)` answers what is in the way (`block`), where the ceiling is (`roof`), whether a place is inside something (`inside`), and what is near (`near`). A box that starts less than 1.5 m above the snow stands in your way. A higher one is a ceiling, and your head stops at it.
- Snow does not fall under a roof.
- Handrails are too high to hop on from flat snow, so `lipsFor` puts a small snow lip in front of each.
- Tall things are ridden from a `bank`: snow piled up behind them that ends .8 m short, a hand above the roof (`TALL` in `urban.js`). Cars, trains and porches have a snow ramp straight onto them. A full pop on flat snow gives .55 to .7 m, so anything you should hop onto without snow stays under .45 m.
- With help on, `settingUp` in `freeride.js` keeps enough speed for the climb up a bank.
- A solid with the look `none` is drawn by `newyorkview.js`, not by `roomsview.js`.
- After a fall your body stops at walls too (`bodies` in `urban.js`).

## Every edge is something to slide

`edgesOf(solids, ground)` in `public/edges.js` works for any place made of boxes, not only for this one. The open top of every box becomes a ledge you can get onto, slide, press and spin off: walls, roofs, cabinets, window sills. Nothing has to be listed. It leaves out tops with something over them and tops more than 4.5 m above the snow, and joins boxes that touch in a line into one long ledge. A box can say more:

- `edge: 'Window sill'` is the name the player sees.
- `edge: false` means nobody slides it. Use it for house fronts and anything only there to stop you.
- Make a sill at least 35 cm deep, or a boot does not fit.

`course.edges` holds them. They are kept apart from `course.features`, so they get no trail markers and no steering help. `course.grinds` is both together, and `course.jibsAt(s, x)` gives what is near. An edge against a wall has a `back`, and there you ride a little further out so that your shoulder clears the wall.

How you get up high: `sills()` in `rooms.js` lays them along a wall in a pattern. Snow has drifted against the wall (`drifts` in the plan), from there a pop reaches the low sill, from its end the next one, and from that a long stone moulding up to 2.3 m over the street. Every hop is .3 to .4 m. A full pop from flat snow gives .55 to .7 m, so keep each step under .45 m.

Beside every flight of stairs `edging()` puts a snowy ledge on both sides.

## The camera

- `course.pitch(s, x)` is how steep it is where the rider is, evened out over some metres, and cameras lean with that. Without `x` it is the middle line, which in a city can be the stairs of a building while you are out on the street.
- `makeClip()` keeps the riding camera out of walls. It looks a third of a second ahead, comes in early and goes back slowly. It ignores columns, posts and sills. `clipBoxes` is the same for a single picture.
- Ceilings are 4.1 to 6 m over the floor, so the camera fits under them. Keep new rooms above 4 m.

## Changing it

1. Change `lay()` in `newyork.js`. Rooms follow each other: add up `long` and `drop`.
2. `node --test test/newyork.test.mjs` rides all five ways, the fire stairs, every hole in a wall and every rail, and checks which things take you without a pop.
3. If the length or the drop changes, change `newyork` in `SIZES` in `public/painted.js`. New card picture: `node tools/shots.mjs newyork`.

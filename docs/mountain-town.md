# Lantern Hollow, the mountain town

A made-up ski and snowboard town you ride through: streets, stairs, low roofs, warm pools, a frozen stream, and straight through four lodges. Link: `/play?park=town#ride`. Run id `hollow`.

It is 574 metres long, 104 wide and drops 66. There is no set way: four rows of houses, and the street across after each row joins everything, so you choose again.

| Row | From your right to your left |
| --- | --- |
| The square, then row 1 | Baker's Lane, Main Street, The Antler Lodge, Church steps, the low roofs |
| Row 2 | The Cable House, Smithy Lane, Clock Street, Goat steps, the warm pools |
| Row 3 | a hidden park on a roof, Lamplighter Lane, Market Street, The Snowbound Hotel, Chapel Lane |
| Row 4 | Tanner Lane, the frozen stream, Quay Street, The Cocoa Works, Sledge Lane |
| The green | heaps, bandstand, pond |

## Files

- `public/town.js`: the layout (`PLAN`), what stands against the house fronts (`FRONT`, `TURN`), the lamps and huts.
- `public/lodgerooms.js`: the rooms as sizes: `greatHall`, `stepAlley`, `roofLine`, `terraces`, `creek`. They give back the same things as those in `rooms.js` (see `new-york.md`), whose `streets()` makes the ground here too.
- `public/townview.js`: houses, lodges inside and out, cable cabins, lanterns, people. `public/townjibs.js`: how benches, sills, balconies, awnings, log piles and bars look.

## Changing it

1. Change `lay()` in `town.js`. Halls and streets in one row must drop the same, or the street across gets steps in it.
2. Anything over .45 m high needs `banked(...)`: snow piled up behind it.
3. Bare walls get window sills and mouldings by themselves (`sills()` in `rooms.js`), on drifted snow. Every solid with an open top can be ridden (`edges.js`): name it with `edge`, or say `edge: false`.
4. Ceilings inside stay 4.2 m or more over your skis.
5. `node --test test/town.test.mjs` rides six ways down, goes in and out of every side door, and tries every rail and sill.
6. If the length or drop changes, change `hollow` in `SIZES` in `public/painted.js`. New card: `node tools/shots.mjs hollow`.

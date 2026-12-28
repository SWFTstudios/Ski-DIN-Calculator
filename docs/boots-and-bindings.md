# Boots and bindings

`public/fitted.js` holds the kinds, the numbers and what they do to the ride. `public/boots.js` draws them. Both are picked in Gear > Wardrobe > Boots.

## Parts that move
Every piece is one shape whose moving parts turn about a hinge: `geometry.userData.open(k)`, 0 shut and 1 open. Ski boots: buckles and cuff. Ski bindings: heel piece and brake. Snowboard boots: cuff. Snowboard bindings: ankle and toe straps, highback, or the step-in catch.

`closed(p)` works out from the ride how far each one is shut, so replays and friends' screens need no extra data. `stepping(p)` says how far each boot has come into its binding. `kit()` in world.js gives the rider the place of the two bindings lying in the snow, and rider.js moves the boot and leg there.

## What they change
`fitted()` gives factors with the same names as a ski's own (shapes.js): edge grip, quick turns, pop, butters, landing, rails, spin. The standard pair at the standard numbers changes nothing at all, and lessons always ride the standard. `give` is how much of a knock the binding takes before it lets go, on top of DIN. `quick` bindings are stepped into standing up. `mount` (`p.boots` in the ride) is for anything that carries a shock from the snow to the body: `stiff`, `lean`, `hold`, `damp`.

## From a source
- Ski boot flex by level: evo, "How to Choose and Size Ski Boots", https://www.evo.com/en-ca/guides/how-to-choose-and-size-ski-boots
- Snowboard binding types, soft and stiff: REI, https://www.rei.com/learn/expert-advice/snowboard-bindings.html
- Flex from 1 to 10, and "Soft boots and stiff bindings will work against each other": evo, https://www.evo.com/blogs/guides/how-to-choose-snowboard-bindings-compatibility

## Chosen for the game
How strongly each number changes the ride (about 15% at most), everything forward lean does, how each kind of boot and binding rides against the others, and the look of every piece. No brand's design is copied.

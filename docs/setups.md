# Your own skis or board

Gear, then "My skis" or "My board" (`#rig`). Someone finds their model and size, or types the numbers off the topsheet, and rides that.

- `public/shapes.js`: camber types, outlines, and how a setup rides. `build(setup, board, length)` gives the numbers for the picture, `feel(build, body height)` the numbers for the ride.
- `public/models.js`: real models with the makers' sizes. Sources: [setup-sources.md](setup-sources.md). Add one as a line in the same form.
- `public/rig.js`: the page. `setupOf` and `store` read and write the setup.
- Saved in `ski-din-v1`: a board under `board`, skis under `skiRide` plus the sizes the binding page already had.

## Rules

- No setup means the ride and the picture from before, number for number (`plain`).
- Lessons ride the same for everyone, whatever is on their feet.
- Friends see the kind of board or ski (`twin-camber`), never its length, because length hints at how tall someone is.
- Camber only shows with weight off (`pose.hung`), because standing on it presses it flat.
- The bend under load is not here. It reads `p.give` (how soft the nose, tail and middle are) and `p.rests` (where each end leaves the snow).

## What comes from sources and what was chosen

From the makers' and shops' guides (Burton, Jones, Rome, Tactics, evo, Blister's Rocker 101):

- Camber pops and grips most and catches most. Rocker is loose, floats and grips least. Flat is between, and steady on rails. Hybrids sit between their parts.
- A shorter sidecut radius turns quicker. Jones calls 5 to 7 m short, 7 to 8.4 medium and 8.5 to 10 long for boards.
- Flex 1 to 3 is soft, 4 to 7 medium, 8 to 10 stiff.
- On an asymmetric board the heel edge has the deeper sidecut.
- Rome disagrees that camber itself gives pop. The game follows the others.

Chosen for the game, because no page gives numbers: how high each camber stands (4 to 8 mm, though Line prints 2 to 4 mm for its skis), how long each rocker is, and how strongly each thing changes the ride. Each skill moves at most about 20% either way; float moves more.

Which camber and shape a real model gets is our reading of the maker's own word for it, such as "Flying V" as rocker with camber feet.

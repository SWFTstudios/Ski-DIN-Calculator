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

Chosen for the game, because no page gives numbers: how high each camber stands (4 to 8 mm, though Line prints 2 to 4 mm for its skis), how long each rocker is, and how strongly each thing changes the ride. How far each skill moves is in `feel`; the next part says why.

Which camber and shape a real model gets is our reading of the maker's own word for it, such as "Flying V" as rocker with camber feet.

## What a setup does to the ride

`feel` in `shapes.js` turns a setup into numbers where 1 is the standard, and `p.gear` carries them into the ride.

| What you change | What happens | Where |
| --- | --- | --- |
| Bindings far back | Tips stay up and turns are easier in powder. The nose is hard to press. Rails, spins and landing backwards get harder, and turns on firm snow start later | `trim`, `deep`, `nose`, `tail`, `rails`, `spin`, `back`, `quick` |
| Bindings far forward | The nose presses easily and the tips dive in powder | the same |
| Skinny skis | Fast from edge to edge and good grip on firm snow. In powder they sink, slow down and come round late | `quick`, `hold`, `deep`, `float` |
| Fat skis | They float and turn easily in powder. Slower on firm snow, wobblier on rails, and both skis on a thin rail takes longer and has to be more level. One ski is as easy as ever | `pair` and `fat` in `steel.js` |
| Soft flex | Presses fold at once, rails are calmer, less pop | `nose`, `tail`, `rails`, `pop` |
| Stiff flex | More pop and grip. A press gives only part of the way, and a little more if you stay on it (`pressure` in `freeride.js`) | the same |
| Race and carving setups | More grip, a lower and wider stance, more lean, and less speed lost in a turn. With both feet pointing forward on a board the chest does too | `carve` |

`trim` is read by the powder stance as well.

"What do you ride for?" on the page sets up one of six kinds (`STYLES`). Their sizes follow these sources: FIS sets at least 30 m of radius, 193 cm and at most 65 mm of waist for men's giant slalom, and 165 cm with at least 63 mm for slalom ([FIS, Nov 2023](https://assets.fis-ski.com/f/252177/3e02fbef6d/specifications_for_alpine_competition_equipment_07-11-2023.pdf)). Race snowboards are 18 to 20 cm wide, with sidecuts of 8 to 11 m for slalom and 12 to 15 m for giant slalom, and boots at about 57 to 63 degrees ([Alpine snowboard guide](https://nicholaswmin.github.io/alpine/articles/alpine-snowboard-guide/article.html), [Alpine Carving](https://www.alpinecarving.com/boards.html)).

Directions come from [Jans](https://www.jans.com/how-to-choose-a-ski-binding-mount-point) and [Wagner](https://www.wagnerskis.com/blogs/journal/hey-baby-whats-your-mounting-point) for the mount point and [Moment](https://www.momentskis.com/pages/ski-width-guide) and [Unofficial Networks](https://unofficialnetworks.com/ski-waist-width-what-it-changes/) for width. How strong each one is was chosen for the game.

## The mono board

One board, both boots side by side and facing forward. Its sizes are those of a real one, 182 cm long and 188 mm wide ([Le Mono](https://www.backcountry.com/faction-skis-le-mono-ski-2027)); its flex is yours to set. It is kept beside your own skis (`mono` in `ski-din-v1`), so it never overwrites their sizes.

- Get it from a second golden trunk at Breckenridge (`LONE` in `finds.js`) or buy it on the setup page with in-game cash (`mono` in `lodge.js`).
- Not possible on it: skating, a wedge, one ski on a rail, both skis like a roof, spread eagle and daffy. To stop you throw it sideways.
- In `rider.js` whatever moves one boot moves the other (`join`). A binding that lets go takes the whole board off (`yard.js`).
- Lessons use the standard skis.

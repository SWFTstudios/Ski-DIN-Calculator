# Moving on foot

How a rider walks, runs, takes stairs, vaults, climbs, jumps and lands, with or without skis or a board. The legs are in `public/onfoot.js`; hands, gear, pockets, ducking and squeezing past are in `public/handling.js`.

## What happens when

| You do | The rider does |
|---|---|
| Walk or run | Steps grow with speed; a boot on the ground stays where it is |
| Walk or run at stairs | One boot per tread, up or down. Running, two treads at a time |
| Walk over something up to 50 cm | Steps up on it, or over it if it is a thin rail |
| Run at a rail up to 1.2 m | Vaults it on one hand |
| Walk into a rail up to 1.2 m | Climbs over it, one leg at a time |
| Go at a wall or ledge up to 1.9 m | Climbs up it |
| Go off an edge | Falls, and takes the landing in the legs |
| Go under a bar higher than 1.2 m | Goes down just far enough, knees first, and slows |
| Pass close to a person, chair or post | Turns that shoulder back and pulls the arms in |
| Walk along a rail or stairs with a handrail | Rests the free hand on it |
| Press Z with your skis or board | Holds it another way: four ways for each, on either side |
| Press Z with empty hands | Hands in pockets, or out |
| Put skis down | Stands them in the snow. Leans them on a wall or ledge within a metre |
| Put a board down | Lays it bindings down, or leans it on a wall |
| Get up from the snow | A hand behind, one leg folded under, up on that knee, a push off the other |
| Stand still | Shifts weight, then fixes goggles, warms hands, stretches, stomps, looks about, checks the wrist, zips up. With skis, stands them on their tails |
| Sprint for a while, then stop | Hands on knees until the breath is back |
| Press Jump while moving | Goes over what is in front, or takes a running leap |

Nothing here turns the player or the camera sideways, except that picking up gear lying down steps you beside it first. A vault only starts if you were already heading over the rail, and you come down on the same heading. In first person the eyes dip towards the rail or edge and come back up.

With skis or a board in one hand only the other one is free, so that one takes the rail, and everything takes about a fifth longer.

Walking is 1.9 m/s. Running starts at 3.5 and grows to 5.6 over about two seconds. Speed, direction and lean all take time to change: turn back at a run and you brake first.

## Read from footage, and chosen

Several people on video were studied as stills (walks, runs, stairs, vaults, climbs, carrying). Angles were judged by eye, to about 10 degrees.

Read: walking step .73 m at 1.4 m/s with the boot down about 60% of the time; running boot down about a third of the time, elbows near 90 degrees; ball of the foot first going down stairs; order and shape of a vault (hand down after the takeoff foot, lead leg over, other leg folded through, run on); landing on both feet when it is a big one; skis with the tails up 20 to 30 degrees behind, the carrying hand still and the other arm swinging.

Chosen: how high you can vault and climb, how long a climb takes, how a real boot step grows between the speeds watched, how much a hard landing slows you, the walking and running speeds, how long before you do something while waiting, and what you do.

## Changing it

- An act is `acting()`: each boot, the hips and the hands follow `[share of the act, value]` points, in metres. `freeride.js` turns that into a pose.
- What shows is kept as plain numbers (`act`, `actT`, `fly`, `soak`, `stepping`, `haste`, ...) that replays, friends and ghosts also get. `net.js` lists them.
- `GRIPS` in `handling.js` has the ways to carry, `IDLES` the small things done while waiting. Names (`NAMED`: which act, idle or grip) are never blended between two values.
- `test/handling.test.mjs` plays every carrying and standing clip of the motion library and fails if a joint jumps.
- Nothing may pass through you: `clearOfBody` and `clearOfGear` in `rider.js` push arms off your trunk, legs and carried gear. `tools/solid/measure.mjs` measures what is left in any clip. Gripping forearms still sink up to 6 cm into carried skis or board.
- A cup, a wave or a dance at the base (`lounge.js`) uses the hand that `freeHand` says is free.
- Run `test/onfoot.test.mjs` afterwards. It fails if a boot slides or goes through a rail, if a knee snaps, or if someone does not end up where they were heading.

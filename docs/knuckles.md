# Knuckles

A knuckle is a long, easy roll of snow with a steep drop behind it. You pop a little just before the edge and float low while the hill falls away.
Ride one on **Knuckle Hill** (`/play#ride`, then Mountain, or run id `knuckle`), or place one in the park builder (Snow, Knuckle).

## Riding it

| Do this | You get |
| --- | --- |
| Hold pop on the way up, let go just before the edge | A low, quiet float. A knuckle never punishes early or late, it only pays best when you are on time |
| Hold pop, push the stick forward or back, then to the side, let go | A nose or tail butter that keeps turning over the edge |
| Keep the stick forward or back in the air | The tips or tails stay down and scrape the snow |
| Press pop again in the air and hold it | Skis: a hand drag, laid back. Snowboard: both hands down, a tripod. Let go to stand up |
| Hold pop in the air, then move the left stick | Picks the hands. Skis: sideways for that hand, back for both hands behind you, forward for both in front. Snowboard: sideways for one hand, back for a layback |
| Stick to the side near the edge with pop held | Wind up against the turn, then let it unwind |

## Building one

`{kind:'knuckle', s, x, ...KNUCKLES.M}` in a run's features (`public/course.js`). Fields, in metres unless said:
`h` height of the roll, `up` length of the way up, `roll` how far it takes to bend over, `fall` how steep the back of the roll is in degrees, `step` how much steeper the hill under the landing gets, also in degrees, `width`, `pace` the speed it is drawn for (m/s).
The camera, markers, sounds and computer riders know the kind already.

## The code

`public/huck.js` holds the rules, with no graphics. On the rider:

| Field | Meaning |
| --- | --- |
| `crest` | The knuckle or roller being ridden up |
| `huck` | Set while in the air off one |
| `trail` | Which end hangs down: 1 nose, -1 tail |
| `skim` | 0 to 1, how much that end is scraping |
| `hands` | 0 to 1, how far a hand is down |
| `handSide`, `handFront` | Which hand, + the left, and reaching in front (+) or thrown back (-) |
| `cork` | -1 to 1, tipped off axis to the inside of a turning butter |
| `lastHuck` | The last one, for judges: `{name, at, parts, points, butter, turned, float, high, drag, hand, skim, low, score, hit, error}`, or `{at, fell:true}` |

These, except `crest`, `huck` and `lastHuck`, go over the network and into ghosts, so they stay plain numbers.

Tests: `test/knuckle.test.mjs`. The moves: `/library`, Knuckle hucks. The shapes and timings come from watching contest and local park footage; no footage is in the game.

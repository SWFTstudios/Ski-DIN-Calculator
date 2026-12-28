# Snowboards on rails

How the rider stands on steel on a snowboard: `deckFeet` (clocks) and `deckPose` (body) in `public/steel.js`, the names in `pressName` in `public/freeride.js`.

Read by eye from stills of street, contest and lesson clips (angles about ±15 degrees, nothing saved or copied). YouTube ids: cWvjRDoWxL8, Zs17ykkm33c, EouyDZIZvJw, LSVn5aI56aU, pfkiK_RBsNc, Qad-j7ZX_T8, zytIW3yXyvs, WWYmSH_Ro3w, 6_fJ4_BUuEM, jFbFDbrHUG0, O5DpwZjCsgA, Px2YuKQVS_g, 3kcgsxcDkIk, aM4Dx66tKTI.

- **Locking in:** the legs reach down almost long (knees 140 to 165), then sink to about 110 in 0.35 to 0.5 s and come most of the way back.
- **Slides:** arms wide and uneven. The shoulders turn less than the board.
- **Presses:** hips over one boot, that knee 135 to 150, the other leg nearly straight, the free end up 5 to 25 degrees.
- **The board bends:** in Elombe's photos and 21 stills of blunt slides and presses, the part under the loaded boot lies flat on the rail and the rest comes up in one even curve past the other boot, 30 to 40 degrees in a held slide and only 8 to 10 in a light press. `pose.arc` (steel.js) is that curve, `bowAt` and `bowed` (rider.js) shape the board and carry the free boot along, and `boardRest` keeps the loaded part on the steel. `p.give` makes a board softer or stiffer (`{nose, tail, mid}`, 1 is a normal park board). No clear photo of a nose or tailslide on a rail was found, so those follow the blunt slide.
- **Spins off:** the arm and shoulders go 0.3 to 0.4 s before the board.
- **The seesaw** (weight from boot to boot, 0.72 s a rock) was not in any of those clips. It is built from how Elombe described it, with the 0.65 to 0.8 s pumping seen on long slides as its tempo.

- **Onto a rail:** a 180 or 270 needs a gap or kicker for the time in the air (`onto` in `public/movelist.js`). Let a grab go about 0.45 s before the steel, or the hand is still on the board as you land. Neither was in the clips: these use the game's own spins and grabs.

On and around steel `FLOW` in `public/freeride.js` caps how fast legs, back and shoulders move, so nothing jumps as you touch or leave.

Names follow Snowboard Addiction's guide to naming jib tricks: noseslide is a boardslide over the front foot, tailslide goes on with the back foot, and a blunt slide is all the way across the rail onto just the tail. "Noseblunt slide" for all the way across onto the nose is our reading.

## Across two rails

Skis or a board turned sideways rest on two rails, boxes or ledges side by side when the gap is shorter than they are and the tops are within 14 cm (`other` in `public/freeride.js`, for skis too). `p.rail` is the one you landed on and `p.twin` the other. You stay where you came down in between, and nothing tips you but a long push. When one of them stops first, or you are knocked off, `comeDown` decides between a step, a stumble and a fall, as on one rail. With Help on, turning across above the gap brings you down on both; with Help off you have to be within reach. Tests: `test/tworails.test.mjs`.

## Getting on: the pop

`public/hopon.js`. From a backside lipslide lesson watched frame by frame (youtube pfkiK_RBsNc, times from the pop):

| When | What the rider does |
| --- | --- |
| 0.75 s before | Low, knees 100 to 110, arms low, head already turned to the rail |
| 0.45 to 0.1 s before | Weight back over the back leg, front arm swinging up to point down the rail |
| Pop | Nose up 20 to 25 degrees, tail leaves last |
| 0.1 s after | Back leg pulls up, the board levels, knees to the chest |
| 0.35 to 0.45 s after | The quarter turn is done. Chest and front arm still point down the rail |

Written lessons agree on coming in at 20 to 30 degrees, turning the shoulders against the board and pulling the legs up:
https://snowboardaddiction.com/blogs/news/58592964-improve-your-backside-boardslides ,
https://snowboardaddiction.com/blogs/training-education/how-to-backside-lipslide-on-a-snowboard ,
https://whitelines.com/snowboarding-advice/trick-tips/rails-jibbing/snowboard-fs-boardslide-jamie-nicholls.html

No source names the edge for every slide. Here a turn towards the chest leaves off the toes and a turn towards the back off the heels, the same as off a jump. That is our choice.

In the game the rider clears the steel by about 20 cm and is in the air for about 0.55 s. With help on, the way across starts when the board leaves the snow, at the speed the
rider had towards the rail. It used to start in the middle of the air, which looked like a magnet.

## Letting go

A press is a drawn bow, on skis and boards. When nothing holds the bent end any more it snaps straight, goes past, and swings out (`public/recoil.js`).

| Measured | Swings a second | How it dies | Source |
|---|---|---|---|
| Ski, back part clamped, tip free (ISO 6267) | 12.0 | a small swing halves in 0.40 s, 0.20 s with a damper | Schwanitz 2018, mdpi.com/2504-3900/2/6/305 |
| Snowboard, clamped at the heel, tip free | 7.8 to 8.1 | 4.7 a second for big swings, 0.8 for ones under 2 mm | doi 10.1007/s12283-022-00382-5 |
| Snowboard lying free | 16, then 37 | 0.3 to 0.6% damping | Fuss 2010, RMIT 27376299 |

In the game: 8 swings a second at the bent end, 9.3 at the other, dying at 6 a second. The first swing back is about 70% of the bend, and little is left after half a second.
Chosen here, not measured: how far the other end answers, how hard the boots are kicked, and that the end you stood on in a tail press stays bent until it is
0.55 m past the edge, 0.22 s at most. Touching down stops it at once.

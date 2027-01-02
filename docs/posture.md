# How the body stands, rides and walks

The body is compared with recordings of people from the CMU motion capture database, not drawn by feel: 43 clips of walking, stairs, stepping over,
ducking and carrying. Nothing from them ships here; `walks.js` has its own source note. `tools/motion/joints.py` reads the `.glb` skeletons.

> The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

| What | People | Before | Now |
| --- | --- | --- | --- |
| Shoulder joints above the hips, share of height | 31 to 34% | 27% | 28% |
| Shoulder joints apart | 21 to 27% | 20% | 20.4% |
| Standing knee | 10 to 17° | 35° | about 15° |
| Thigh behind you at the end of a walking step | 16 to 29° | 4° | 21° |
| Lean going up stairs, middle of the clip | 3 to 10° | 12° | 8° |
| Boots apart while ducking | 24 to 32% | 10% | a good step wider |
| Lean riding along on skis | no recording | 24° | about 7° (4 to 13) |
| Knees riding along on skis | no recording | 50° | 34° |
| Lean asking for speed on skis | no recording | 38° | 19° |

- **Back and shoulder blades** (`yoked()` in `shape.js`): below the shoulder the arm bone no longer drags the back panel with it, so there is no deep groove between back and arm.
- **Riding** (`ride_` in `freeride.js`): tall over the feet by default. Asking for speed brings the hands up in front at the waist. A real tuck starts above 11 m/s and is complete at 18. Arms still hang when you let go.
- **Ski boots**: the ankle hardly moves, so the heel leaves late and low, and the hips do more of the work ([Lann vel Lace and Błażkiewicz 2021](https://reference-global.com/article/10.2478/bhk-2021-0020)).
- **Binding angles**: `STANCES` in `shapes.js`, sources in `setup-sources.md`.

The riding numbers are our choice, by eye. The recordings have no skiers in them.

## Body measurements

The drawn body (`cutBody` in anatomy.js) is checked against the 2012 US Army body survey, men and women together, as parts of body height: waist breadth 16.5 in a hundred
(the figure had 14.5), chest depth about 14, forearm 5.3 at its thickest (had 4.5). Hips, thighs, calves, upper arms and the distance between the shoulder joints already matched.
The changes are made on the cutting body, before the sliders, so every build keeps them.

## Muscle

The figure is MakeHuman's with most of its muscle shape (`tools/body/human.mjs`, 85 parts in a hundred of "max muscle"). On top of that `cutBody` lifts the skin where each
muscle lies (`lobe` round the arm, `bulge` round the leg): shoulder cap, biceps, triceps, the two bellies of the forearm, the point of the elbow, front and back of the thigh,
kneecap and calf. Elbows and knees share their skin between the two bones over a hand's width, so they bend round.
The `flex` attribute marks biceps, the back of the thigh and the calf. The body's shader reads how far each elbow and knee is bent from its two bones and swells those
muscles, at no cost per frame outside the graphics card. Snug cloth (the base layer) is shaded by the same folds as skin, so the shape shows through.
The trunk has its own relief in `cutBody` (`relief`): chest, breastbone, stomach, collar bones, shoulder blades, spine and seat. After the shape is changed every point's direction
is worked out again from its triangles, so the light sees the muscle, and the shade in the folds (`cave`) is taken from the finished shape. `look.layer` sets the base layer's colour.

## Anatomy

`public/muscles.js` is the rider's anatomy: 29 muscles a side, each a belly between a place on one bone and a place on another (`MUSCLES`). It does three things.
`fieldAt` tells `cutBody` which muscles lie under each point of skin, so the skin is lifted over every belly and remembers up to four of them (`pull`, `swell`).
`tensed` measures every muscle's length on the bones after each pose; a shorter muscle is thicker and a stretched one thinner (`tone`, 58 numbers), and the body's
shader moves the skin by that. `anatomyGeo` draws the bones and muscles themselves: a rider made with `anatomy: true` and `base: true` shows them instead of skin.
The hand-made lumps on arms, legs and trunk are gone. To change the body's shape, move or resize a muscle. Riders in crowds (`lite`) skip the measuring.

### Sharper relief

The lift of the skin over the muscles is sharpened once per figure (`SHARP` in `anatomy.js`): a smoothed copy of the lift is taken away from it, so crests stand higher and the grooves between muscles are cut. `teeFit` in `rider.js` finds the T-shirt's open edges, lays each sleeve hem flat across the arm and draws the collar in (`NECK_IN`).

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

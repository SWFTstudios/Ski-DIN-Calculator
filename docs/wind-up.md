# The wind-up and the throw in a trick tip

Elombe asked to see how the body, and above all the shoulders, sets and winds up for a trick, and then how it throws, from your own eyes and from outside, for skiers and snowboarders.

- **Before this the 3D rider of a tip did not wind up.** They rode to the lip square and the turn began by itself in the air.
- **Now** `moveOf()` in `public/trickmoves.js` says how hard a trick is thrown (`p.taught`: about half for a 180, all of it from a 720, less when riding backwards because the shoulders are open already), and `public/takeoff.js`, the game's own take-off, does the rest: chest and arms turn away from the spin while the hips stay, unwind through the lip, throw open, and the hips follow. It never touches the stick, so "In the game" shows the same controls as before.
- **Moments.** `windSteps()` in `public/trickcoach.js` reads the wind-up off the ride and adds "Wind up" and "Throw". A straight flip gets "Throw" only.
- **What you see.** A dial from above, shoulders over hips, in every view. In the outside views a gold arrow round the chest shows the way the shoulders have gone, and the camera moves in. The whole trick slows down from the wind-up to just after the throw.
- **Not covered:** spins onto and off rails, halfpipe walls and butters. They turn from something else than a wind-up on a ramp.

The shape and timing come from film of five take-offs (frame by frame, angles to about 10 degrees) and from written coaching:
[US Sports Camps, 540s and 720s](https://www.ussportscamps.com/tips/how-to-spin-540s-and-720s-on-skis),
[Snowboard Addiction, entry paths for spinning](https://snowboardaddiction.com/blogs/spins/entry-paths-for-spinning) and
[Snowboard Addiction, spins on large jumps](https://snowboardaddiction.com/blogs/jumping/10481297-how-to-spin-frontside-180s-360s-540s-720s-on-large-jumps).
The dial's degrees are the 3D rider's, not measured on a person.

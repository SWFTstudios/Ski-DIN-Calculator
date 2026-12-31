# Snowboard flips

Code: `public/sideflip.js`. Tests: `test/sideflip.test.mjs`. Clips: `b-air-wildcat`, `b-air-tamedog`, `b-backflip`, `b-front-flip` and the two back first in `public/movelist.js`.

- **Wildcat and tamedog:** the board keeps pointing the way you ride and you go over the tail or the nose, like a cartwheel.
- **Backflip and front flip:** the board is turned across the way you ride and you go over the heels or the toes. It comes straight again to land.

That is how [Dope's trick guide](https://www.dopesnow.com/mag/snowboard-trick-names/) tells wildcat and backflip apart. [Snowboarding Profiles](https://snowboardingprofiles.com/snowboards-tricks-definitions) and [Snowboarding Days](https://www.snowboardingdays.com/snowboarding-trick-names-list/) also describe the wildcat and tamedog as cartwheels over tail and nose. No page read had an agreed name for each side, so a flip over the toes is called a front flip here and one over the heels a backflip, whichever way the chest faces.

**Riding it:** flip with the stick, and hold the grab thumb in the middle on the way over. The chest looks down the hill unless the stick leans to a side.
The quarter turn is only laid over the drawn flight (`squareYaw`), so spins, flips and landings count as before.

# How fast a flip goes, on skis and a board

Code: `public/whip.js`, used by `freespin.js` (Free tricks) and `turnOver` in `freeride.js` (Guided). Tests: `test/whip.test.mjs`.

- **A push** (or a stick already held at the pop, or one key press) is one flip that takes the whole flight. The body is one long line (`laidOut` in `form.js`). You are stretched like Superman, arms long past the head and legs apart, until there is only just time to finish it. Then you tuck, go round about 2.5 times as fast, and open for the snow (`tuckNow` in `whip.js`). With under .75 s of air it does nothing, so a pop on the flat stays upright.
- **Mixing slow and fast.** Hold the stick part of the way (under about 70 percent) for a moment and it is yours: push further to tuck and speed up, ease off or pull against it to stretch and slow down. Tucked all the way round, one flip becomes two. A stick held at the edge from the start, and a key, keep the timing above.
- **A flick** is a stick thrown from the middle to the edge in about 40 ms. By 100 ms it is a push. **A second push** the same way adds turn too, which is how keys do it. Holding after a flick stays tucked: seven flips on a jump with 3 s of air. Letting go lands the nearest whole number, with help on.
- A thumb put straight down on the edge of the pad is a push, not a flick.
- Off-axis flips (rodeo, misty) in Guided tricks keep their old speed: they need the time left over to spin.
- Computer riders keep the old speed. Knuckles and rails are untouched.

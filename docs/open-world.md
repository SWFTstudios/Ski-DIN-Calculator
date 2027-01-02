# The open world around the resorts

In free roam you can leave the resort. The land between and around the mountains is real ground you ride and climb, and at Summit County you can go from Copper to Breckenridge and Keystone.

## The ground

    python3 tools/wild.py [region]   # public/land/wild<region>.js, after tools/roam.py
    node tools/pack.mjs              # a pack for each region; --upload before you deploy
    node --test test/openworld.test.mjs

- A region is one grid, 32 m between heights, with its resorts where they really stand. `AROUND` in `public/course.js` says which region a resort is in.
- `public/wilds.js` reads it. Inside a resort its own finer survey is used, and the two are brought together at the edge, so there is no step. You are held only where the region ends.
- `public/wildview.js` draws all of it far away. `public/roamview.js` draws the ground and trees near you, in and out of the resort.
- There are no roads, towns, or lifts of other resorts out there.

## From one mountain to the next

Each resort has its own map, which way is down included. Near a neighbour `beyond()` in `public/world.js` loads it, builds it a piece at a time, and then swaps the map under you. Place, height, heading, speed and camera stay as they were. What you add to the rider in map coordinates has to be moved in `cross()` too. `onEarth(s, x)` and `fromEarth(e, n)` go between the map and metres east and north.

You can do it on a snowmobile too: it comes with you, but not while you are getting on or off, or in the air. One you parked stays on the map it was parked on.

A recording ends at the swap and a new one starts.

## Climbing

- Skins on skis (`skins` in `public/freeride.js`), walking with the board or skis on your back otherwise. Climbing is faster than in real life, so a peak takes minutes and not hours.
- Stand still and the peaks in view show their names (`public/summits.js`). Tap one to make it your waypoint. Reaching the top counts it. Nothing turns you or the camera towards it.

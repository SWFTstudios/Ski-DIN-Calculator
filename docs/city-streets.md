# Foundry Hill, the city street park

A made-up city district set up for a street event: one street down a hill, 516 m long, with nine spots, about 255 rails and ledges, 11 wall rides, four containers and a crowd of about 3,000. Run id `foundry`. No real city, building, event or logo.

- `public/urban.js`: the shapes crews put up (`SHAPES`, `put`), and what stands round them (`dressing`): barriers, people, scaffolding, lights, footbridges.
- `public/wallride.js`: riding up a wall, along it and off it.
- `public/city.js`: the numbers. `lay()` walks down the street and puts each row and spot where it goes. After that it fills every gap that is still open with short, low rails. `streets()` turns it into the ground, the walls and where a rider can be. `kerb(s, side)` is where the barrier stands.
- `public/cityview.js` draws the houses, steps and crossings, `public/urbanview.js` the shapes and the event, `public/contestview.js` the people. They cheer when you land something.
- `public/course.js`: rails can list `level`, true heights along the rail, for steel put up over stairs.

## What it follows

Real street events were studied from pictures and written descriptions, not from video. What they share, and what this street keeps to:

- A new row every 12 to 20 m, five to eight lines side by side, and no two next to each other alike.
- Neighbours 1.2 to 3.2 m apart, middle to middle, so you can hop from one to the other.
- Things you hop onto are 36 to 40 cm high, with snow shovelled up to their end as wide as the bar. Without that snow, a skier with Help on rails off had about half a metre to pop in and hit the end one time in three; with it, next to never. It is left out where the gap to the bar before is the trick. Higher things have a bigger snow ramp, up to 6 cm below the steel.
- The course starts from a tower, the crowd stands right behind the barriers, and the biggest thing comes last.

## Sizes

- Steps are 15.2 cm high and 35.6 cm deep, a broad public stair of about 23 degrees. Steeper stairs threw the rider clean over the rail.
- Ledges beside stairs are 36 cm high: higher ones can't be reached on Advanced, where nothing helps you on.
- Handrails are 86 to 90 cm high. They start level on the upper landing and end just past the last step.
- The Sixteen is 8 steps, a 4.5 m landing and 8 more, so its rail is a down-flat-down 13 m long.
- A rider who just stands there comes to each spot at about 18 to 33 km/h. The streets fall 3 to 5 degrees.
- One lane, 8.5 to 10.7 m right of the middle, stays open from top to bottom.

These are choices, not measurements of a real place.

## Trying again

Each spot is a marker already: "Go back" (G on a keyboard) returns you to its run-in at the speed you would have had. Hold it to set your own marker, which then wins. The mountain menu has a card for the city, on the shelf "City streets", and its map lists the spots.

## Changing it

Rail and jump physics are not here: they are in `freeride.js` and `jam.js`. After moving anything, run `test/city.test.mjs`. It rides every rail and wall, looks for things that stand inside each other, and checks that the lane is open. If a rail throws you off early, make the street above it less steep. If the length or the drop changes, change `foundry` in `SIZES` in `public/painted.js`, and take the card picture again with `node tools/shots.mjs foundry`.

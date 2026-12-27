# Foundry Hill, the city street park

A made-up city district: one street down a hill, 544 m long, with eight spots. Run id `foundry`. No real city, building or logo.

- `public/city.js`: the numbers. `lay()` walks down the street and puts each spot where it goes: ground, stairs, rails, ledges, snow lips. `streets()` turns that into the ground, the walls and where a rider can be.
- `public/cityview.js`: how it looks. Houses, steps, walls, lamps, cars and people, joined into a few shapes.
- `public/course.js`: rails can list `level`, true heights along the rail, for steel put up over stairs.

## Sizes

- Steps are 15.2 cm high and 35.6 cm deep, a broad public stair of about 23 degrees. Steeper stairs threw the rider clean over the rail.
- Ledges beside stairs are 36 cm high: higher ones can't be reached on Advanced, where nothing helps you on.
- Handrails are 86 to 90 cm high. They start level on the upper landing and end just past the last step.
- The Sixteen is 8 steps, a 4.5 m landing and 8 more, so its rail is a down-flat-down 13 m long.
- Every spot has at least 30 m of clear street before it. A rider who just stands there arrives at about 23 to 30 km/h.

These are choices, not measurements of a real place.

## Trying again

Each spot is a marker already: "Go back" (G on a keyboard) returns you to its run-in at the speed you would have had. Hold it to set your own marker, which then wins. The mountain menu has a card for the city, on the shelf "City streets", and its map lists the spots.

## Changing it

Rail and jump physics are not here: they are in `freeride.js`. After moving anything, run `test/city.test.mjs`. It rides every rail and checks the run-ins and walls. If a rail throws you off early, make the street above it less steep.

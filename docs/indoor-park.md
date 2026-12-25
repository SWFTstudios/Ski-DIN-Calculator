# Big SNOW indoor park

**From the venue.** [Its press page](https://www.bigsnowamericandream.com/press-room/) gives a drop of 160 ft (48.768 m) and grades from 3% to 26%. The run is about 1,000 ft long and [about fifty yards wide](https://www.outsideonline.com/2407582/big-snow-indoor-skiing-new-jersey?scope=anon). The game uses 300 m by 46 m. The quoted 10% average doesn't fit a 160 ft drop in 1,000 ft, so the game's line averages about 16%.

**From the park map and photos.** Northern Lights park runs the full length down one wall, under the quad. Switchback is beside it from the top. Half way down the hall opens out for Perfect Slope and the banked turns of Lil' Dipper, with a moving carpet beside each. The photos gave the white trussed roof, round lamps, panel walls with black crash mats, dark nets, chairs hung from the roof, and blue boxes with solid sides.

**Estimated.** Heights of the walls and roof, the width of the upper hall, the slope between top and bottom, and every obstacle and its place. The platter lift isn't drawn. Signs are our own; the venue's logo, map artwork and photos aren't used.

## In the code

- `INDOOR` in `public/course.js` holds the slope, the obstacles and `decor.hall`: where the wall steps out, the nets, the carpets and the lift.
- `public/hall.js` draws the building, lamps, chairs, carpets and people.
- `course.room()` keeps riders inside the walls and on their own side of a net, on the snow and in the air. Outdoors it is the old limit, 6 m past the edge.
- `banks` is a feature kind: an S-shaped channel with banked turns.

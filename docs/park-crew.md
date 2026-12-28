# The park crew

Files: `public/parkcrew.js` (rules, snow, layouts), `public/ask.js` (questions), `public/lesson.js` (step by step lessons), `public/firstpark.js` (the first lesson), `public/builder.js` (the screen). `ask.js` and `lesson.js` know nothing of parks, so other builders can use them.

## Three styles
| | Snow | Crew hours | The crew's word |
|---|---|---|---|
| Like a real crew | runs out | run out | the park opens only when every must-fix is gone |
| A bit of both | twice as much | no limit | tips |
| Anything goes | no limit | no limit | silent |

The style, the winter and whether the park is open stay on the device. They are not in a park's link.

## What is measured
- **Snow**: the real volume of the piece's shape over the bare hill.
- **Speed**: the test rider of `parkfit.js`, on a normal day, 6% slower and 6% faster.
- **Landing**: equivalent fall height, the drop onto flat ground that would feel the same. Worked out from the speed into the snow at touchdown.
- **Room to get ready**: seconds between the end of one piece and the next on the same line.

## Where it comes from
- A rail takes about an hour and a jump a couple; wrong spacing marks a new crew: [Mount Snow, HuffPost](https://www.huffingtonpost.com/entry/how-it-works-terrain-park_b_6879998.html)
- About 100 m³ and three hours for one medium jump; fall height as a measure; 3 to 10 m linked to severe injuries: [Petrone and others, arXiv 1611.04448](https://arxiv.org/abs/1611.04448)
- Testing before opening, storms, landings of 30 degrees: [Keystone, OpenSnow](https://opensnow.com/news/post/ski-resort-operations-terrain-parks)
- Raking times, salting, following the ground: [Palisades Tahoe](https://blog.palisadestahoe.com/operations/operations-blog-terrain-parks-deep-dive)
- Raking at closing: [Sugarloaf](https://www.sugarloaf.com/blog/a-day-in-the-life-of-a-stp-team-member)
- Mending by hand or closing: [Breckenridge, Newschoolers](https://www.newschoolers.com/news/build-it-and-they-will-come.2408/)

## Our own numbers, not from a source
How much snow and how many hours a hill gets, 1.6 s to get ready, 6% for slow and fast days, 2.5 m clear beside a landing, and the limits on landings: a tip from 2.6 m and a must-fix from 4 m. The game's jumps are flown faster and further than real ones, so 4 m is looser than a real crew would allow. This is a game, not advice for building a real jump.

## Street jams
The hill "City street" is a closed-off street, 26 m wide and 400 m long, between houses, shops, crowd barriers, light towers and banners (`makeCity` in cityview.js with an empty plan, and `dressing` in urban.js). Its pieces are in the groups Street and City, and every other piece works there too. The first piece can stand 28 m from the start, 46 m on the snowy hills.

- Rails, boxes and jibs may stand side by side on any hill, from about 1 m apart. Only a run-in ramp must stay clear of the next one's steel. Hold to a side and pop, and you hop to the neighbour if it is 1 to 3 m away.
- Street steel has no ramp. A small lip of snow is raked in front of it only where nothing else stands (`lead` in course.js).
- The City pieces, twin rails, plinko and the like are the shapes of urban.js, set down by `city()` in parks.js. Wall rides and containers can stand right at the edge: only their foot has to be on the course. The drop-in tower is not a piece, because from above it is a step 2 m high.
- `strips` in parks.js is what each piece stands on, part by part: steel, ramp or solid. `beside` says whether two of them can stand like that.
- Stairs stand on the hill by themselves: a ramp up, a deck, and steps down. The handrail is 84 cm high: pop at least 2 m before it.
- `ROWS` in parkcrew.js are the rows the computer lays out: 12 to 20 m apart, three to six lines side by side, neighbours 1.2 to 3 m apart, staggered short rails for swap after swap, the biggest stairs last. The spacing is our reading of pictures and course drawings of Red Bull and other street contests, not published numbers. No course, name or logo is copied.
- After the rows, short rails, ledges, tables and barriers go wherever one still fits with 3 m to spare up and down its line, until the park is full.
- In the street the crew asks for .25 s between pieces, not 1.6 s, because stringing them together is the point.
- A park holds 140 pieces. Older copies of the game open at most 48.

## Steel you bend yourself
`public/bend.js`, the piece "Your own rail" (letter 1) in the group Your own. A list of one to eight sections, each with a length, a height at its end and a turn to the left. Pull a ball on the hill to change length and turn, or use the buttons, which also change the height. It can be a rail, a tube, a box or a ledge.

- `settle` gives the nearest shape that can be built: 1 to 8 m a section, 36 m in all, 0.3 to 3 m high, no steeper than 40 cm a metre, at most 8 degrees a metre and 45 degrees off straight. These limits are our own choice.
- In the park's name every section follows its rail as the letter 2 and four digits, and takes one of the park's 140 places. Never change what the digits mean: old links are written with them.
- Its outline is as wide to both sides as it bends to one, so a strong bend needs room on its other side too.
- Compare shapes with `shapeKey`, not with letter and size.
- Pieces with `kinds` have different things as sizes: City finds (3) and Giant things (4) hold ten shapes of urban.js.
- The street's crowd is `decor.dress`. It leaves out the stretches where a wall ride stands at the edge, and is hidden while you build.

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

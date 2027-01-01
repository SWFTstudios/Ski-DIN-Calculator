# Contests

`public/contest.js` runs an event, `contestui.js` shows it, `arena.js` and `contestview.js` set the stage, and `world.js` draws the riders. Only the competitors are on the course. Everybody else stands behind the fences.

| Kind | Who rides | How |
| --- | --- | --- |
| Slopestyle, halfpipe, big air | 6 | One at a time. The gate stays shut until the course is clear, and the leader goes last |
| Best trick, knuckle huck | 10 | A jam session: one drops in after the other, all at once |
| Race | 1, 2, 4 or 7, your choice | Side by side out of the gate. Alone is a time attack |
| Slalom | 1, 2, 4 or 7 | Up to three side by side, each through their own gates. The others go after |

- `FORMATS` holds the race sizes, `ridersIn(event, size)` says how many are in an event. The story, the phone and links to a contest from there always use `race` (4). A series brings its own people, `SERIES[].names`, and fills a jam session up to ten.
- Alone or against one rival counts for your best time, but not as a podium, for the story or for your record on that level.
- **Start gate:** `venue.gates` puts one stall in front of everybody in the front row. The bar swings open when it is their time (`wait`).
- **Fences:** nets run down both sides of a closed course, with banners and people at the jumps, the start and the finish. On an open mountain they follow the race's trail. They are only to look at: you can still ride through one and cut a corner.
- **Slalom gates:** `poles(event, lane)`, a gate every 30 m, left and right in turn. Your line is red and blue, the others are pale. Past a gate and not between its poles adds two seconds (`LATE`). A slalom needs about 300 m without jumps, rails or deep snow, and 13 m of room to each side.
- **The edges:** blue dye runs down both sides of the snow you ride, with arrows on the snow in a race. A race has a pair of red or blue flags every 38 m (`gatesAt`). The dye stops beside a halfpipe.
- **The arrow:** `waymarks` in arena.js lists what comes next (gate, jump, rail, finish) and `wayarrow.js` hangs a green arrow over it, in the world and not on the screen. It moves on a moment before you get there, in a slalom only once you are past. In a park it picks the line nearest to you. Look away and it waits at the side of the picture. It never steers. Races on built worlds (race.js) use it too.

Tests: `test/contest.test.mjs`.

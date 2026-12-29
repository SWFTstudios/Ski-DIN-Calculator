# Shovels: your own booters and trails

On any mountain you can ride anywhere (`course.open`), step out of your skis and take out the shovel. Face down the hill and a green outline shows where the booter would stand; it is red, and the game says why, where it can't be. Every scoop is snow on the pile, and it can be ridden at any size: 30 scoops make a full 1.9 m booter, about 35 seconds of digging alone. Pushing the stick stops. You can also pack a trail by walking it with the shovel out, to keep your speed in deep snow.

| File | What it does |
| --- | --- |
| `public/dig.js` | All of the rules, without graphics: how big a pile is (`sizeOf`), what throws you (`booter`), how firm the snow is around it (`makeWorks`), where you can dig (`spotFor`), how you and your crew dig (`makeDigger`, `helpOut`), saving, and what comes from friends (`heard`) |
| `public/shovelview.js` | The shovel in the hands and the outline on the snow |
| `public/roam.js` | Counts what has been dug as part of the hill, so riding, walking, falling and the helpers that look for jumps need nothing special |
| `public/roamview.js` | Draws a pile with a fine mesh of its own (`pile`) and works out only the snow around a change again (`mend`) |
| `src/dug.js`, `src/room.js` | What the group's server lets through |
| `test/dig.test.mjs` | Digs, rides every size on skis and a board, packs a trail, and checks saving, friends and crew |

- **Riding it**: a dug booter is a jump like any other: its shape gives the angle and the speed gives the air. Nothing steers you or carries you to a landing. The spot needs 10% of slope below it.
- **Where not**: groomed trails, near lifts and buildings, with a tree in the way, next to a rail, or on top of another jump.
- **How long it stays**: on this device (`steez-dug` in localStorage), 12 booters and 6 trails per mountain, the oldest go first. "Knock it down" flattens one of yours. They are part of a saved game (`KEYS` in `saves.js`): going back to a save brings back what stood then, and a new game starts on untouched snow.
- **Friends**: in a private group everybody on the same mountain sees the pile grow and can dig on it too; scoops add up. Whoever joins later is told what is there. A friend's booter leaves with the group unless you helped dig it. Nothing is sent on the shared mountain or on worlds, where strangers meet.
- **Crew**: up to three of your story crew who stand near you step out and dig with you, and are back on their skis when it is done or when you ride off.
- Adding a rider field: `SPADE` in dig.js is part of `MOVES`, so recordings, friends and ghosts show the shovel. Its place in `NUMS` (net.js) must not move.

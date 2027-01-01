# The small things riders do

`public/habits.js` has 138 small movements the body makes by itself: on skis, on a board and in boots. Before, there were about 14 of them.
They are designed by hand from what people on a mountain do. None of them is a recording.

- **When they play:** standing on foot, walking, waiting on skis or a board, riding along with your hands off the controls, in the last seconds before a jump, after a landing from a real jump, and after a fall.
- **When they stop:** the moment you turn, brake, push, crouch or pop. None of them changes your speed, your line or where you look. In first person the head stays still (`p.eyed`).
- **How one is picked:** by situation, by what your hands hold (poles, a camera, gear on the shoulder), by cold or tired, and never one of the last twelve.
- **Friends and replays** see them too: a rider does one with `p.idle` (its number in `IDLES`, below zero for the left hand) and `p.idleT`. Recordings keep the number, so add new ones at the end of the list.
- **Hands and elbows:** `rider.js` takes a hand round the front of its own shoulder on the way up to the face (`p.lofty`), and lets the elbow go out to the side.

Add one: a line at the end of `HABITS`. The top of the file explains the measures. It shows up in `/library` by itself, under riding, waiting, standing or ways to walk.

Check it: `node --test test/habits.test.mjs`, `node tools/solid/measure.mjs 'habit-*' 'b-habit-*'` for anything going through anything, and look at it from two sides in the library.

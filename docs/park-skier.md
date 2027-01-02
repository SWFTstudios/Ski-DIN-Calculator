# How a park skier moves

`public/parkski.js` shapes the arms and the feet of a skier round a trick. A snowboarder has none of it. It only changes how the body looks: the ride, its speed and its line stay the same.

It comes from studying film of four professional park skiers, two with poles and two without, a picture every tenth of a second. No footage is in this repository.

| When | With empty hands | With poles |
| --- | --- | --- |
| Riding in | One ski half a boot ahead, hands hanging low | The same, hands by the hips |
| Before the lip | Arms sink behind the hips | Arms drop back a little |
| Off the lip | The leading arm goes up and out, the other across | Both lead from in front, closer in |
| Wound right up | Folded down, the trailing hand by the boots | Not folded as far |
| On steel | As before: one arm high, one wide | Poles level beside the hips, elbows bent |
| Turning on or off steel | As before | Hands wrap in front, then open to stop the turn |
| After the landing | Arms still out for .3 s, then both hands low in front of the knees | Hands low in front of the knees |

Two numbers on the rider carry it, so replays, ghosts and friends' screens show the same: `staggered` and `armSwing`. They are on the end of NUMS in `public/net.js`.

Things to know:

- The ski that is ahead never changes over on the way up to a lip.
- A fold deeper than the one in the code traps the front arm behind the knee, and it snaps free at the lip. `test/parkski.test.mjs` measures the fastest any hand moves in one frame.
- Check `node tools/solid/real.mjs spin-540 cork-900-mute wind-up gap-270-swap` after changing where a hand goes.

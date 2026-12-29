# Heli-skiing

Cloudbreak is a made-up backcountry mountain with nothing built on it: no lifts, signs, jumps or rails. You start at a helipad, choose who comes along and where to drop in, fly up through the clouds, and ride down with your crew on the radio.

| File | What it does |
| --- | --- |
| `public/cloudbreak.js` | The mountain: shape, rock, trees, the four lines (`DROPS`), the pad (`PAD`) and how high the clouds lie (`CLOUD`) |
| `public/helibase.js` | The choice at the pad: who flies with you and where you drop in |
| `public/heliski.js` | The flight. `makeFlight` is the plan in plain numbers, `makeHeliski` plays it |
| `public/cloudsea.js` | The clouds: a floor from above, a thin ceiling from below, white inside. The sky draws them on to the horizon (`sea` in `mountain.js`) |
| `public/radio.js` | Who says what on the radio, and all the lines (`LINES`) |
| `test/heliski.test.mjs` | Flies and rides all four lines |

## The flight

Six shots, 31 seconds: lift off (4.4), up through the clouds (4.6), inside looking out past your crew (4.6), touch down (4.2), everybody steps out and gets low (4.4), the helicopter leaves over your heads and the camera follows it round until your whole line lies below you, then settles behind you (8.6). You are already rolling when it hands over.

- Any press goes straight to the ride. The camera is only taken during the flight, never while you ride.
- The whole flight plays the first time you pick a line in a visit. After that only the last shot. Settings, "Arrive by lift or helicopter" makes it always short, or off.
- Reduced motion plays only the last shot, without the camera turning after the helicopter.
- Ride to the pad at the bottom to fly again.

## Who comes along

Your story crew, once you have met them (`docs/story-crew.md`). What you choose at the pad is kept in `S.heli.with` and counts on this mountain only, so flying alone does not send your crew home anywhere else. In a group online, a contest or the story you fly alone. Friends online in the same helicopter is not built.

`/play#try-crew` has the crew met on a preview address.

## The radio

Only people who are on the hill with you talk. Alone you hear the pilot. Lines are text on screen with a small click, at least 6.5 seconds apart except after a fall. Each is a whole English sentence kept in one place, so it can be translated, and later recorded by `voices.js`.

## Another mountain

Give its plan `heli: {s, x}` and `cloud: s` beside what `level()` returns, and its RUNS entry `heli: true` with `decor.wild`. `DROPS` in `helibase.js` and `radio.js` comes from Cloudbreak and has to be looked up by mountain then.

## Where the numbers come from

The mountain, the shots and their timing are chosen by eye. Gravity and landings are the same as on the real mountains. Snow on the lines lies deep (`soft` in `roam.js`), but it slows you as if it were shallower (`firm`), because with the full drag nobody carried enough speed to fly off the cliffs.

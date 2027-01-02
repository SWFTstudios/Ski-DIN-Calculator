# Snowmobiles

On a mountain you can ride anywhere, a snowmobile takes you off the trails and into the backcountry, with your skis or board on the back.

## How it plays

- Two stand near the top and the bottom of every lift, off the trail. Off the lifts, **Call a snowmobile** in your buttons brings one to where you stand, if there is room.
- Beside one, on skis or on foot: **Ride the snowmobile**. Your skis or board go on the rack.
- Forward is gas, back is the brake, and holding back once you stand still reverses. Left and right steer, and you lean with it. Look around as you do on skis.
- Stop, then **Get off** (or the bindings key). Your skis or board lie beside you, so you can click in and drop in right there.
- It stays where you left it, also the next time you play. One of your own on each mountain.
- On groomed trails it goes about 45 km/h. Off piste it does about 100.
- Steep hills need a run-up. Too slow in deep snow on a steep face and the track digs in: let it roll back, or turn down the hill.
- It jumps. Too hard a landing, a tree at more than 30 km/h or a hill too steep to cross throws you off. You get up, your skis or board are near you, and so is the snowmobile.
- It never runs people over: it stops short of them.
- Your story crew get one each when you ride yours, and ride on their own ahead of you, beside you and behind. They wait on theirs while you are off for a moment, and go back to skis or board when you click in. None of them cuts across in front of you (`public/convoy.js`, [story crew](story-crew.md)).
- Friends in your group see you on it, hear it come, and see where you left it. So do replays.
- Not in contests, lessons, split screen or on single runs.

## How it works

`public/sled.js` has all the rules and no graphics, `public/sledview.js` the machine, its snow and its marks. You are somebody on foot with `p.sled` above 0, so everything that is off while you walk (pops, grabs, rails) is off here too. All of it is plain numbers on the rider (`SLED`), which `net.js` sends, so friends and replays need nothing else.

- While you ride, the snowmobile is the rider: `s`, `x`, `base` and `turn` as always. Parked, it is `sledS`, `sledX`, `sledW` (which way it points, as `base + turn`).
- Nothing turns it but you. The camera comes round behind it as it does behind skis.
- It may go anywhere the course has ground. Nothing in here assumes `s` is above 0 or below the length of the run.
- Where you left it is in `steez-sled` on the device and in saved games.
- `world.sleds`: `on()`, `off()`, `call()`, `near()`, `mine`, `ready()`.

## The numbers

Worked out from what machines of this kind weigh and do, then checked against how it should feel. They are not measurements of one model.

| | |
|---|---|
| Weight with fuel, rider and gear | 310 kg |
| Power that reaches the snow | 66 kW, a little over half of a 120 kW engine |
| Top speed in deep snow, on the flat | about 97 km/h |
| Steepest start from standing in deep snow | about 27° |
| With a run-up at 72 km/h | 35° for more than 100 m, 45° for 30 m |
| Rolls over on a side hill | 49° |

## Checks

`test/sled.test.mjs`: speed, climbs, brake, steering, jumps, the stands, on and off, saving, trees, and what friends get.

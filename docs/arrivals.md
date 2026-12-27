# Arriving at a mountain

You do not just appear on a mountain. On the real ones you ride up on the lift that really goes there, sitting beside other riders. In the backcountry a helicopter brings you up, hovers with the door downhill, and you hop out into the snow. From the moment you leave the sill you are riding: the ride engine does the fall and the landing, and nothing steers you.

| File | What it does |
| --- | --- |
| `public/arrival.js` | `ARRIVALS` says which places have one. `makeDrop` is the plan: where the helicopter and the camera are at every moment. `makeArrivals` plays it |
| `public/helicopter.js` | The helicopter, drawn in code. Loaded the first time it is needed |
| `public/hub.js`, `ARRIVE` | Starts it after you pick a spot, and listens for the press that skips it |
| `public/world.js` | Holds the ride while you are aboard and hands the picture back |
| `public/powder.js`, `blow` | The snow under the rotor |
| `public/rideup.js` | Riding up. `makeRide` is the plan: the chair, the riders and the camera at every moment. `makeRideUp` plays it, `seated` is how you sit |
| `public/liftline.js` | Where a lift's towers and cable are, and which lift goes to a spot. The lifts you see on the mountain use it too |
| `public/chairs.js` | The chair and the gondola cabin, drawn in code |
| `test/rideup.test.mjs` | Every lift on every free roam mountain: seats clear of the snow, no jumps, the camera above the ground |
| `test/arrival.test.mjs` | Smooth, clear of the ground, and you land on your feet on skis and a board at every level |

## Riding up

- Three shots: the chair from the side (3.6 s), over your shoulders towards the top (2.9 s; inside the cabin on a gondola), and gliding off (2.6 s). Then you stand at the spot you picked, facing down.
- It is the lift you picked, or the nearest one whose top is not below your spot. No lift within 1,500 m, or only a carpet or a drag lift: you simply start.
- Getting on a lift while you ride plays it too.
- The others are the computer riders. They set off around you at the top. With computer riders set to nobody you ride up alone.
- Friends online ride up with you. "Line up and drop in together" takes the whole group to the top of the mountain, and on a mountain with free roam everyone rides the same lift first, then the countdown runs at the top (`lineUp` in online.js). Nothing new is sent: each phone seats the group in the order of the riders' numbers, so everyone sits in the same place on every screen. Four fit on a chair or in a cabin, and the rest sit on the next one. The clock runs it, not the frames, so a slow phone gets off at the same moment. Skipping ends it for you only, and you wait at the top. Going to a mountain by yourself while friends are online still means riding up alone.
- Any press ends it. The second time up the same lift in a visit only the gliding off plays.
- Tower height, spacing and speeds are set by eye. The lines, names and gondolas are the real ones from the resort data.

## The rules for the helicopter

- Three shots: beside the helicopter (3.4 s), over your shoulder at the door (2.7 s), and from the snow as you hop (1.1 s).
- Any key, tap or button goes straight to the hop. Pause pauses it.
- The whole flight plays once per place in a visit. After that only the hop. Starting over, the marker and lessons never play it.
- Reduced motion gives one still shot from the snow.
- It only comes where a rotor fits (`roomToLand`): no rock, trees, jumps or steep ground close by. Elsewhere you simply start.
- Pause, Settings, Arrive by lift or helicopter: the whole way, just the end, or off.
- Not in split screen or in replays yet. Single trails and the made-up mountains have no arrival yet.

## Another place

Add its run to `ARRIVALS`. The plan reads the ground under it, so there is nothing to place by hand. Then look at it from the snow and from the door: the shots were set by eye at The Needle.

## Where the numbers come from

Only the rotor is from a source: 10.69 m across with three blades, from the page of a helicopter used for heliskiing (Airbus H125). The hover height, the timing and the shots are chosen by eye, not measured from footage. In real heliskiing you normally get out with the skids on the snow and put your skis on after it has gone. Hopping out of a hover with skis on is what film riders do, and is here because it is more fun.

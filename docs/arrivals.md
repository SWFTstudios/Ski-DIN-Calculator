# Arriving at a mountain

Pick a spot in the backcountry and you do not just appear there. A helicopter brings you up, hovers with the door downhill, and you hop out into the snow. From the moment you leave the sill you are riding: the ride engine does the fall and the landing, and nothing steers you.

| File | What it does |
| --- | --- |
| `public/arrival.js` | `ARRIVALS` says which places have one. `makeDrop` is the plan: where the helicopter and the camera are at every moment. `makeArrivals` plays it |
| `public/helicopter.js` | The helicopter, drawn in code. Loaded the first time it is needed |
| `public/hub.js`, `ARRIVE` | Starts it after you pick a spot, and listens for the press that skips it |
| `public/world.js` | Holds the ride while you are aboard and hands the picture back |
| `public/powder.js`, `blow` | The snow under the rotor |
| `test/arrival.test.mjs` | Smooth, clear of the ground, and you land on your feet on skis and a board at every level |

## The rules

- Three shots: beside the helicopter (3.4 s), over your shoulder at the door (2.7 s), and from the snow as you hop (1.1 s).
- Any key, tap or button goes straight to the hop. Pause pauses it.
- The whole flight plays once per place in a visit. After that only the hop. Starting over, the marker and lessons never play it.
- Reduced motion gives one still shot from the snow.
- It only comes where a rotor fits (`roomToLand`): no rock, trees, jumps or steep ground close by. Elsewhere you simply start.
- Pause, Settings, Arrive by helicopter: the whole flight, just the jump, or off.
- Not in split screen, in replays or on free roam mountains yet.

## Another place

Add its run to `ARRIVALS`. The plan reads the ground under it, so there is nothing to place by hand. Then look at it from the snow and from the door: the shots were set by eye at The Needle.

## Where the numbers come from

Only the rotor is from a source: 10.69 m across with three blades, from the page of a helicopter used for heliskiing (Airbus H125). The hover height, the timing and the shots are chosen by eye, not measured from footage. In real heliskiing you normally get out with the skids on the snow and put your skis on after it has gone. Hopping out of a hover with skis on is what film riders do, and is here because it is more fun.

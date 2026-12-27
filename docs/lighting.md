# Light that belongs to a place

`public/lighting.js`. The sun, the sky and the sharp shadows round the rider are still in `mountain.js`. This file adds the light that makes one spot
different from the next: pools of lamplight, soft shade beside big things, long shadows out to where you can see, dark rooms, and colour thrown up
from the floor.

## How it works

A picture of the ground, 960 metres to a side with a cell every 3 metres, travels with the rider. `lightAt` works out what reaches each cell, once.
New tiles are worked out for about 3 milliseconds a frame while you ride. Every lit material looks its own spot up in that picture, through a few
lines added to three.js's own `lights_fragment_end`. So a hundred lamps cost a phone the same as one, and no object needs a material of its own.

- **Close by**, the sharp shadow picture is used. Where it ends (24 metres on a phone, up to 80 on a strong computer) the long shadows take over.
  The two lightest graphics steps have no sharp shadows at all, and now get the long ones.
- **Strong computers** also work out which side the lamplight comes from, and show the beam under a hanging lamp.
- `MeshBasicMaterial` is not touched by any of this: use it for what glows.

## Lighting a made-up world

Put these on the course:

| Field | Shape | Meaning |
|---|---|---|
| `lights` | `{s, x, up, colour, power, reach, kind}` | `up` is metres above the ground there, `reach` where it has faded to nothing. 1 is a string of bulbs, 1.5 a big lamp from 40 metres up. |
| `dark` | `{s0, s1, x0, x1, level}` | A room with less light. 1 is as outside, 0 is black. |
| `blocks` | `[s, x, r, tall]` | What stands in the light. The same list riders run into. |
| `lightWalls` | `{x, tall}` | Walls along the whole hill. |

A lamp with the kind `pendant` gets a shade, a cable and a beam drawn for it. `shelf`, `sign`, `strip` and `window` get no halo, every other kind does.
The Toy Store's lamps are in `toyLamps`.

Lamps only show if the general light leaves room for them: about 1.9 for the key light and 1.45 for the fill (`weather.js`), where midday on a real
mountain has 2.35 and 2.15.

## Real mountains

Nothing to set. Every tree and every solid building of the village stands in the light (`woods`). The floor of a room you can walk into
(docs/inside.md) gets none of that shade, because its own lamps are on. There are no lamps, because the floodlights and the
village light their own surroundings already. Halls and the city street are left as they were.

## Limits

- A cell is 3 metres, so a long shadow is soft and has no detail.
- The picture knows the ground only. Something under a bridge or in a room above another is lit as if it stood on the ground below.
- Painted trees do not get darker inside a wood.
- Not timed on a real phone.

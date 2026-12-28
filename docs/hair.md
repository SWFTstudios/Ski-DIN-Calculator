# Hair

`public/hair.js` holds every haircut. The names shown in the wardrobe are in `SLOTS.style` in `public/wardrobe.js`, and the groups in the Hair section are `CUTS` in `public/hub.js`.

A cut is made of up to two parts, listed in `CUTS` in `hair.js`:

- **fur**: short hair grown out of the scalp in layers. `at(a, y)` says how thick and how long it is at each spot. Fades live here. `face.js` draws it.
- **locks**: longer hair, braids, locs, spikes and tails. Each lock is a tapered tube laid over the skull. What hangs down is tied to `dangle.js`, so it swings in wind, spins and falls.

`hairdo()` is given what is on the head: nothing, a soft hat or a helmet. With a hat or helmet on, only the hair that comes out below it is made. When a soft hat falls off in a crash, `rider.js` puts on a second head with the whole cut. Hanging pieces stay as they are.

Rider options: `style` (the cut), `hair` (color), `wisps` (two strands in front of the face mask) and `tuck` (all hair tucked in under a hat). Hats and masks listed in `COVERS` in `wear.js` hide the whole head, so no hair is drawn with them. With a hood on the back, long hair lies in the hood and comes over the shoulders in front.

## Adding a cut

1. Add it to `FUR` or `LOCKS`, and to `CUTS`, in `hair.js`.
2. Add its name to `SLOTS.style.items` in `wardrobe.js`, to a group in `hub.js`, and to the four `lang-*.js` files.
3. Pick who models it in `HAIR` in `tools/thumbs.mjs`, then run `node tools/thumbs.mjs`.
4. Look at it from the front, side and back, with a helmet, with a hat and with no hat. `test/hair.test.mjs` checks that nothing hangs in the face and that no cut is too heavy.

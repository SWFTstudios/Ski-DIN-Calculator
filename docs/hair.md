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

## The neck

On a bare face or a beard nothing lies round the neck: the face mesh brings its own skin down to the collar of the base layer, and `skinOf` in `face.js` cuts it off in one clean line there. `nape` says how much each point stays with the shoulders (1 at the collar, 0 under the jaw). The shader bends the rest with the head, and lets go on the side the head tips towards. `nape` in `anatomy.js` is the same rule for the body underneath, so change both together. The body's own neck above the collar isn't drawn then. With a tube, skull mask or bandana the cloth ring in `makeHead` covers the neck as before.

## Folds of skin and strands of hair

`hollows()` in stuff.js says, for every point of a shape, how far it lies under the surface round it. The face (`cave` in face.js) and the body (anatomy.js) use it to put shade
in every fold: nostrils, eye corners, under the lip, collar bones. It is worked out once per head shape and once for the body.

Long hair gets its strands in the shared gear shader. `lock()` in hair.js tells each point how far round the lock it is, and `join()` in kit.js puts that number after the point of the
`stuff` number (always under .5, so the material stays the same). Anything else made of hair has no such number and stays plain.

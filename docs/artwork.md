# Artwork

![Painted skis, boards, boxes, barrels and flags](artwork.webp)

The original eight designs are drawn in code by `tools/art`. [First Light](first-light.md) adds three designs and a park sheet built from generated imagery and original procedural graphics in `tools/firstlight`. KIOSK lettering and symbols come from the brand.

| What | Where |
| --- | --- |
| Eleven painted graphics for skis and snowboards, top and underside | `public/art/<id>-ski.webp`, `<id>-board.webp` |
| Prints for boxes and barrels, and six tall flags | `public/art/park.webp` |
| The code that puts them on the 3D shapes | `public/artwork.js` |

## Add a ski or board graphic

1. Add a design to `DESIGNS` in `tools/art/designs.js`. `under` draws the plain ground, `over` the picture on it. Draw it lying along the ski, tip first.
2. Run `node tools/art/decks.mjs <id>`. The KIOSK design needs the `onlyatthekiosk-website` repository next to this one.
3. Name its ground color in `PAINTED` in `artwork.js` and `GROUND` in `wardrobe.js`, and the graphic itself in the `art` list in `wardrobe.js`.
4. Add the two files to `src/worker.js`, then run `node tools/thumbs.mjs` for the wardrobe pictures. `test/artwork.test.mjs` says what is missing.

A pair of skis shares one picture, half on each ski, so it joins up when they lie side by side. Another base color in the wardrobe repaints only the plain ground.

## Prints in the park

`node tools/art/decks.mjs park` draws the sheet from `tools/art/park.js`. A row is 6 metres of print and repeats. `wrapOf` in `artwork.js` decides which box or barrel gets which print: it is always the same one, and some keep their own paint. Ledges, street rails, logs and the made-up worlds' giant rails are left alone.

Tall flags stand by the start and finish and beside every other jump, not indoors and not in the city. They are to look at only: nobody can hit one.

## Rules

- The game's own name is never in a picture, because it may change.
- No real brands or riders' names, except KIOSK. Its first K is turned round on purpose.
- A sheet stays under 400 KB, and a ski's picture is fetched only when someone wears it.

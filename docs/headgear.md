# Hats, glasses and masks

Everything worn on the head except hair. Each thing can be put on and taken off, and most of them change what you see in first person.

| File | Job |
| --- | --- |
| `kit.js` | the park helmet, goggles, speed shades, face covers |
| `wear.js` | soft hats and the covers over a helmet (ears, mohawk, dino, bunny) |
| `headgear.js` | all other glasses, the helmet visor, new helmets, masks over the whole head, and what each looks like from inside |
| `goggles.js` | draws the view from inside: `GLASS` for goggles, `FRAMES` for the rest |
| `wardrobe.js` | the free ones |
| `lodge.js` | the ones you buy or find |

## Add a pair of glasses

1. Give it an outline in `OUTLINE`, or its own shape in `specs`, and a line in `GLASSES`. `kind` is the view from inside; use one that is there, or add a shape to `framed` in `goggles.js`.
2. Put it in `SLOTS.eyes` in `wardrobe.js` (free) or in `lodge.js` (`price` for the shop, `price: null` and `how` for a hidden one).
3. Run `node tools/thumbs.mjs`, and again with `--lodge`.

## Add a hat or mask

Add it to `LIDS` and `MADE_OF`. A mask that hides the whole head also goes in `MASKS`: then no goggles, face or hair are drawn with it. The edge of a hat you can see from under it goes in `PEAK`.

## Rules for the view

- The middle of the picture always stays clear, because that is where you ride. The inner halves of the rims are only a ghost, as they are with two real eyes.
- Everything is out of focus and lit by the hill, so it goes dark at night.
- On a narrow phone the lenses keep their shape, and you see over and under them.
- Water, breath fog and the wiping glove need a lens: `hasLens`.
- What a crash takes off you also comes off your view: `seenThrough(look, lost)`.

## The BOOM glasses

They stand in for the ZOOM glasses of the old TV show. ZOOM is a registered trademark of the WGBH Educational Foundation, so the game has its own word with the same two Os to look out of.

## Golden trunks

`RARE` in `finds.js` puts one golden trunk on each of the 14 mountains with free roam, further from the trails than the normal one. The clue is `how` in `lodge.js`. `test/finds.test.mjs` checks that it names the trail nearest to the trunk.

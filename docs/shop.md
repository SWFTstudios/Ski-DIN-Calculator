# The shop you walk into

Second Chair stands at every base with room for it: one floor, its own door, and two shop windows you can really look through. Sal keeps it. The few huts high on the mountain (`big: 0`) keep Sal's counter inside the lodge.

Everything costs the game's own cash (`wallet.js`). There is no real money in the shop. The KIOSK rail is free to wear and shows no price and no link.

## Which file does what

| File | Job |
| --- | --- |
| `village.js` | `store(...)` puts the building at a base |
| `inside.js` | `stock(S)` furnishes the shop. `wares` is the list of things for sale and where each one hangs |
| `insideview.js` | draws the shelves, the till, the mirror and the old chair |
| `shopview.js` | draws the goods: dressed dummies, heads with goggles and hats, skis or boards |
| `shopping.js` | what is in reach, the card with your choices, what Sal says about each thing, where the camera goes. No drawing |
| `lodge.js` | names, prices and looks of the gear |
| `hub.js` | `SHELVES` knows your cash, what you own and what you wear |

## Add something to the shelves

1. Add it to `items` in `lodge.js`, with a price and what it changes on the rider.
2. Give Sal a line for it in `PITCH` in `shopping.js`. A test fails when one is missing.
3. Put its id in `RACKS` in `inside.js`. Hats and glasses lie on three tables: `head`, `cool` and `odd`.

## Hooks for the story

The story sets these on `world.hang`. Without them the shop works on its own.

- `phones = () => [{ id, name, price, note, mine }]` fills the phone case. It stays shut until there is something in it.
- `buyPhone = id => true or false` takes the cash and hands over the phone.
- `scene = who => null` or `{ line, answers: [[what you say, what they say back, run?], ...] }`. For Sal `who.id` is `sal`. When it gives null Sal says what is in `SAL` in `shopping.js`.

Sal is `SAL_IS` in `smalltalk.js`: the same face, beard, clothes and build everywhere. Sal says "clean", never "proud", and always leaves one seat of the chair free.

## Try-on

What you put on without paying stays on while you look round, and goes back when you walk out of the door. Walking off closes the card.

## Merch: real clothes, outside the shop

Merch on the Rider page (`/play#merch`, `kioskRack` in `hub.js`) is the KIOSK rail of the wardrobe. Players wear a piece for free and add it to their picks (`S.picks`, such as `ess-tee.1`: piece, color). Nothing is sold in the game: each piece links to its own page on onlyatthekiosk.com. `/api/kiosk` gives `sale` (which pieces are out) and `open` (false while the shop has no way to take payment, so the game says "The shop opens soon"). It turns to "On sale now" by itself.

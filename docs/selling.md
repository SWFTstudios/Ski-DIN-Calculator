# Selling the full game

One payment on Stripe's own page unlocks the full game for one account: everything past the demo in the browser, and the Mac and Windows downloads. A refund or a lost dispute takes it back by itself. The code is `src/pay.js`, `public/offer.js` (the sheet in the game), `public/pro.html` (a parent's link, and the page after paying) and `public/get.html` (price and downloads). All three share one look, `public/deal.css`: a picture, the price, one button.

**Nobody signs in to buy.** The button goes straight to Stripe (`pay/buy`). The email typed there makes the account, and the browser that paid is signed in to it once. If that email has an account already, the game opens on it, but only the owner of the email gets in, with a code. If it owned the game already, the payment is sent back by itself. "Ask a parent" still needs the player's account first, because the game has to go to somebody.

**It is off.** While it is off, everybody has the full game, as before.

| Worker setting | What it does |
| --- | --- |
| `PAY` | `test` or `live`. Nothing is sold without it. |
| `STRIPE_KEY`, `STRIPE_HOOK` | Secrets. The key must match `PAY`, so a real key does nothing in test mode. |
| `GAME_CENTS` | The price, such as `1999`. No price, no game sale. |
| `GAME_PRO` | `1` puts SWFT SNOW Pro in the game, and then Pro isn't sold alone. |

## For other parts of the game

- `ACCOUNT.full()` says whether this player may open everything. It answers at once from what the device remembers, also offline. The page hears a `steez-full` event when the answer changes.
- `<button data-game>` opens the offer, anywhere in the game.
- `window.STEEZ_APP` of `ios` or `android` hides the web purchase, because the App Store and Google Play have their own rules. Signing in there still unlocks what somebody owns.
- Installers go in the `laps-clips` bucket as `apps/SWFT-SNOW-mac.dmg` and `apps/SWFT-SNOW-windows.exe`. Until a file is there, the page says "coming soon".

The check in the page keeps honest people out, no more: the game's files are public, and so is this repository. Only the downloads are checked by the server.

## Before real money

1. A pretend purchase and a refund on the test copy, steez-pro-test. Done with the first version on January 2, 2027; the version where nobody signs in first needs one more.
2. A lawyer's look at the terms, the refund wording and sales tax.
3. Migrations 0006, 0013 and 0015 on the live database.
4. A live webhook to `/api/pay/hook` for the same five events as the test one, and the live key and hook as secrets. A restricted key needs to write Checkout Sessions and Refunds.
5. `PAY=live` with the price, and Elombe's clear yes.

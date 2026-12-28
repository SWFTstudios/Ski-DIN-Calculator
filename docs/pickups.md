# Pom-poms, hidden gear and lost mittens

Elombe asked for chimes, points sounds and pickup and smash animations in the made-up worlds, and for hidden things to find on every map, free roam included. The names, sounds and art are our own. Nothing is taken from another game.

**What there is**
- Pom-poms: only in made-up worlds. Strings of nine along the trails, arcs behind the giant kickers, lines over the giant rails. 25 points each, 150 more for a whole string, paid once you are back on the snow. They grow back after 45 seconds.
- Golden trunks: one more on each of the 14 mountains with free roam (`RARE`), further from the trails, with a clue in the pause menu. See docs/headgear.md.
- Gear trunks: one on each mountain (`TRUNKS` in `public/finds.js`), each with a piece from `public/lodge.js` that has no price.
- Lost mittens: six on each free roam mountain, one beside each trail elsewhere. Every two make the next pair in `PAIRS`. After the last pair each one pays $5 of game cash.

**Rules**
- Nothing here turns the rider or moves the camera.
- Real mountains stay quiet: no poms and no points sounds there, only the finds and two soft notes when something is close.
- What you own is in `wallet.js`: `gear:<id>` for a piece, `found:<where>` for a mitten. Nothing costs real money.
- Off in lessons, split screen and parks players built. In contests poms pay nothing. A replay shows poms popping but earns nothing.

**Files**: `finds.js` (where things are, picking them up, no graphics), `findsview.js` (how they look), `findsui.js` and `finds.css` (counter, big words, card, menu page, icons), `chimes.js` (sounds, played through `sound.js`).

**To add a piece of hidden gear**: add it to `lodge.js` with `price: null` and a `how`, name it in `TRUNKS`, run `node tools/thumbs.mjs --lodge`.

**To hide something for a side mission**: push `{id, run, kind, name, item, s, x, when}` to `EXTRA`. `when` is a function that says if it is wanted now. `onFind(f => …)` is told each time something is found.

`test/finds.test.mjs` checks that every hidden thing on every map can be reached.

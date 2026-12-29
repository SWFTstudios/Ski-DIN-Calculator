# Flags

A player can pick their nation's flag: under Me, in the menu under Rider, or beside their name in Ride with friends. There is none until they pick one.

- `public/flags.js` holds the list (`CODES`), the names in every language of the game, the search and the page you pick on. The browser itself knows the names (`Intl.DisplayNames`), so there is nothing to translate.
- `public/flags.webp` is one picture with every flag on it, made by `node tools/flags.mjs` from flag-icons (MIT licence). It is only loaded once a flag is on screen.
- The choice is `S.flag`, a small code such as `fr` or `gb-sct`. It travels in a rider's look, beside the jacket and pants colours (`WEAR` in `hub.js`, `publicLook` in `src/api.js`).
- It shows after a name with `FLAGS.attr(code)` in HTML, or `FLAGS.on(element, code)` on a name tag. On the jacket it is a patch on the chest and the back, drawn in `kioskprint.js`.
- Friends in a private group see it, and so does anyone who opens your ghost, your guest rider or your public profile. Strangers on shared mountains, worlds and boards don't: `stranger` in `src/room.js` and `clean` in `src/lobby.js` take it off.
- Your story crew has no flag, and none shows while you ride as one of them.

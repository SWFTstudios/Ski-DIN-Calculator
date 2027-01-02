# Worlds players build

A world is a whole made-up mountain that a player lays out: 3 to 8 drops, 1 to 4 routes, up to 120 pieces and one of six looks. It is raised by the same code as Leviathan Peak (see [made-up-mountains.md](made-up-mountains.md)) and ridden the same way, with no edges.

- `public/realm.js`: the pieces (`PIECES`), the looks (`THEMES`), the rules (`clash`, `nearest`), the changes (`moveWay`, `moveDrop`, `addDrop`, `addRoute` and so on), made-up worlds from a number (`dream`) and the worlds to start from (`STARTERS`). `planOf` turns a world into a plan for `raise` in `peaks.js`.
- `public/realmfit.js`: the test rider. It runs in a worker while you build. `good`, `miss`, `hard` and `rough` are what it can say about a piece.
- `public/realmview.js`: the model of the mountain and your fingers on it. The ground is rough (a point every 32 m) while something moves and finer (16 m) once it stands still. The ride itself uses 8 m.
- `public/realmbuilder.js`: the buttons, the list of worlds, undo and links. The styles are at the end of `public/builder.css`.

## The link

A world is written in the name of its run: `own2`, then the look, the drops, the routes and six characters for each piece. A link is `/play#world-2...` with the name of the world after a dot. Nothing is kept on the server, and groups, ghosts and replays carry the world in the name of the run.

- **Never change or reuse a letter in `PIECES`, and never reorder a list** (`THEMES`, `STEEP`, `WILD`, `FACES`, `LEVELS`, `NAMES`, `INKS`, sizes). Old links are written with them. Add at the end instead.
- `decode` checks every number and gives null for anything the builder couldn't have made.
- Names of routes are picked from `NAMES`, so a link can't put rude words on the mountain. The name of the world itself is typed, shown as plain text and at most 24 characters.

## To add a piece

Add a line to `PIECES` with an unused letter, its sizes, the ground it takes (`box`) and how it is set out (`put`). Give it an icon in `ICON` in `realmbuilder.js`. If it is a new kind of scenery, draw it in `peaksview.js` or `worldsview.js` and give it a simple shape in `pieces()` in `realmview.js`. Then run `node --test test/realm.test.mjs`.

## The crew, the three styles and the first lesson

They work as in the park builder ([park-crew.md](park-crew.md)) and share its questions (`ask.js`), its lesson card (`lesson.js`) and the names of its styles.

- `public/realmcrew.js`: what each style allows (`STYLES`, `allowed`, `budget`), what the crew says (`check`, from what the test rider found), what could mend it (`cures`), the mountain they lay out from a few answers (`plan`) and one more piece (`suggest`). No graphics.
- **Like a real crew**: big snow or sundown only, plain kickers, long rails, wide slides and the land itself. Crew days run out: 30, and 24 for each drop. **Those numbers, and the days each piece takes, are made up for the game.** Nobody builds rails of 280 metres for real, so this is stricter, not true to life.
- The style stays on the device. It is not in the link, so friends and the gallery never see it.
- "Fix it" makes a few small changes, and the test rider (`realmfit.js`) tries them one by one until one rides well.
- After changing `plan`, ride a few hundred of its mountains with `check` in `realmfit.js`. At the last try 1 piece in 2,780 went wrong.
- `public/firstworld.js`: the first lesson, a mountain with one empty way down. Its steps are ridden through in `test/realmcrew.test.mjs`.
- "Build a park" asks one trail or a whole mountain, and carries the style over (`ask` in `realmbuilder.js`).

## The gallery

Elombe chose on December 27, 2026 that every world waits for the owner's yes before anyone else sees it. `src/gallery.js` has the rules and `public/gallery.js` the screens. The owner's page is `/review.html`, and new worlds send the owner an email at most every 12 hours.

- A world is waiting, shown, refused or taken down, hidden (three signed-in people reported it), or taken back by its builder while a report is still open. Changing a world makes a new one, which has to be looked at again.
- One person can send 5 worlds a day and have 40 in all. The same world goes in once.
- The server only checks that a world is letters and digits. `decode` in the game refuses anything the builder couldn't have made, so such a world is never drawn.
- `goodName` stops the obvious bad names. It can't catch everything, which is why the owner looks.
- Builders are called something like "Frosty Marmot 23", worked out from their account. No email, name or profile is sent out.
- Before publishing: `npx wrangler d1 migrations apply laps --remote`. Migration 0006 belongs to SWFT SNOW Pro.

## Library, hanging out and races

All of it is opt-in. Riding a world never connects you to anyone, and with no signal the library, the clock and your own best times still work.

- **Courses.** The gallery takes parks (`own1...`) as well as worlds (`own2...`). `peek` in `public/gallery.js` draws either.
- **Library** (`public/mylibrary.js`): worlds and courses you keep, on this device only, 200 at most. It shows on the mountain menu as "Your library".
- **Hanging out is switched off** until Elombe and a lawyer say yes (Elombe's choice, December 27, 2026, for all riding with strangers). The switch is the one in `docs/shared-mountain.md`, and that page lists what has to happen first. Off means the server refuses and the buttons are hidden. Everything else works without it.
- **Hanging out** (`src/room.js`, `public/online.js`): `/api/room/world-<id>` finds the fullest room of that world with a free place, 8 riders each. Links are `/play#meet-<id>`. Only worlds shown in the gallery have rooms.
- **The same checks as the shared mountain, on the server.** Signed in, not on hold, and through the way in (`missing()` in `src/entry.js`: age, a parent's yes from 13 to 17, the rules, an open area). The game asks with a POST first, because a browser can't say why a live connection was refused. A room only listens to riders the Worker let in. When a parent or the owner takes back the yes, `out()` closes their place at once.
- **Strangers never get words from each other.** The server makes up the names, nobody can type, and the set phrases (`WAVES` in `online.js`) only work in a private group. Of gestures you see a wave, a high five or a cheer (`plain()` in `public/net.js`).
- **Hide or report** (`/api/room/world-<id>/report`) cuts both off at once and is kept on the account, so they never share a room again. It works for people who just left too. Three people's reports keep someone out.
- **Races** (`public/race.js` for the rules, `racing.js` for the screens, `raceview.js` for the gates): every route of a world and every course has a start, gates and a finish worked out from the layout. A missed gate costs 5 seconds. Nothing steers you.
- **Best times** (`world_times`): one per rider and route, the best 20 kept, with the line so others can chase it. It needs an account and the player presses the button for each time. The server can't prove a time was really ridden, so treat the board as friendly.
- Before publishing: `npx wrangler d1 migrations apply laps --remote` for migration 0008.

# The demo

One mountain (Steez Mountain, where act one is set), act one of the story, the lessons, and a list of eight things to try. `public/demo.js` says what is in it, `demoTick` in `hub.js` looks at the ride, and `test/demo.test.mjs` checks it.

## When it is on

`DEMO.on` is true at the address `/demo`, and at any address for a player for whom `ACCOUNT.full()` is false. While nothing is for sale `full()` is true for everybody, so `/play` is the full game and only `/demo` is the demo. `/demo` is the same page as `/play`, and the rider, tricks and story are the same saved ones, so nothing is lost on the way to the full game.

## How it goes

1. The welcome and the first lesson, as for anybody new.
2. The story is on from the first ride: roam about, land three tricks, ride down, and Pip asks about the competition.
3. After act one the story stops (`onlyAct` in `story.js`). Once you stand still, the page **The demo** opens, one time, with what else there is to try.
4. Whatever is not in the demo leads to the page **The full game**. Its button plays the full game for whoever may, and is `data-game` (the way to get it) for everybody else.

## Changing it

- **A thing to try:** an entry in `TASKS`. `met(x)` looks at what `demoTick` hands over.
- **A page or a hill that is free:** add it to `PAGES` or `RUNS`. A new page in the pause menu is not in the demo until it is in `PAGES`.
- **What the full game has:** `FULL`. Keep it true.
- **To try the competition quickly** on a preview address: `/demo#try-jam`, one run away from the question.

Not closed off: practice drills on a trick's page, which borrow other hills for one jump, and joining a friend's group by link.

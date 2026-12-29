# Live updates

People who are playing hear about a new version while they ride: a card comes up, Menu gets a dot, and the pause menu says **New update**. That opens a few slides with what changed, the version number and the time, and a button that loads the new version. Every version stays in the list under Learn, What's new.

## Every time something goes live

    node tools/update.mjs "Night skiing everywhere" "Ride under the lights at all nine mountains."

It adds a line at the top of `public/updates.json` and gives `public/sw.js` a new cache name (`--cache laps-300` if you were given one). Write it for players: what they can do now, in a sentence or two. `--pic` takes a picture that is already served, 800 by 500, else a mountain is shown. Then add the words in the other languages to the same line, as `"fr":["Title","Line"]`, `de`, `es` and `ja`. They travel with the line because a page that is already open can't know them.

- A version's number is its place in the list, so there is no number to type and none to clash. If two branches both added a line, keep both, the one that goes live last on top.
- Never take a line out: the numbers after it would move.
- The time is when the line was written until it goes live, then when Cloudflare got it. Right before a late publish, `node tools/update.mjs --now` sets it again.
- `test/live.test.mjs` fails if the newest line and the cache name don't belong together. If it goes live like that anyway, players still hear about it, as "Small fixes and improvements" with a number in between, such as 257.1.

## How it works

`src/updates.js` numbers the list and answers `/api/live?v=257` with whatever is newer. An open game asks every two minutes while it is on screen (`public/live.js`), and counts a new version once it has seen it twice, because for up to a minute some servers still hand out the old one. Nothing is downloaded during a ride and nothing restarts by itself.

Versions 1 to 256 were filled in afterwards from the pull requests, at the time each was merged, which is not always the minute it went live.

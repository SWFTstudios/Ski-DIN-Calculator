# Friends and their clips

Pause, Friends, My friends (`public/pals.js`, `src/pals.js`). You see your friends' newest clips and send a cheer.

## Why it works this way

Players can be 13, clips can show real people, and riding with strangers waits for a lawyer (`docs/shared-mountain.md`). So nothing here lets strangers find each other:

- No search, no suggestions, no list of players. Someone is only found through the link they sent (`/play#pal-…`), which they can stop at any time.
- Both sides say yes. Opening a link shows a name and asks nothing until you press the button.
- Nobody can write anything. A cheer is one of three words, `CHEERS`.
- A clip is private until its owner ticks "Show to my friends". That is separate from "Show on my profile", which makes it public.
- You see who cheered for your clip. On a friend's clip you only see how many, since you may not know those people.
- Block, report and hold work as everywhere else (`src/safety.js`): a block ends the friendship and outlasts the link, three people's reports hide a clip until the owner looks, and someone on hold is not seen.

A feed that everyone can see, or an "add friend" button on public profiles, puts strangers together. That has to ask `missing()` in `src/entry.js` first.

## Good to know

- 200 friends each, 50 questions waiting each way, the newest 40 clips.
- A friend's link is kept on the device until it is answered, so someone new can make an account first.
- The page asks the server when it is opened and once after signing in. It doesn't keep asking while you ride.
- Migration `0012_friends.sql` goes on the live database **before** deploying, or saving and opening clips fails.

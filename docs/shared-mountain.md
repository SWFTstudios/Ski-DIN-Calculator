# The shared mountain

Two groups of up to four ride one mountain together without knowing each other. Elombe chose this on December 27, 2026, on one condition: it stays off until Elombe and a lawyer say yes. While it is off, the server answers 404 and the game shows no button for it.

## What keeps it safe

- You need an account and have to go through the way in (`src/entry.js`), one step at a time. The server checks every step each time someone asks for a place and each time they connect.
  1. **Place.** It is only open in the countries in `STRANGERS_IN` (just the US unless it is set), and not in the US states in `STRANGERS_NOT` (such as `"TX,UT"`). Cloudflare tells us where a connection seems to come from.
  2. **Age.** Month and year of birth. The first answer counts. We keep only 13 to 17 or 18 and older. Someone who says they are under 13 stays out, and the owner gets a report to look at the account.
  3. **A parent's permission from 13 to 17.** The parent gets an email with a link that works for 7 days, says they are 18 or older and the parent or guardian, and agrees to the rules. A second email confirms it and lets them take it back at any time, which takes the teen off the mountain at once. This follows the "email plus" method in the US children's privacy rule, 16 CFR 312.5(b)(2)(viii), although that rule is only about children under 13.
  4. **The rules.** An unticked box and "I agree" for `public/shared.html`. We keep the version and the time.
- The server makes up a name for everyone, such as "Frosty Falcon". A player's own name, tag, height and build are never sent.
- There is no chat. Names of tricks, ghosts, parks people built and "line up together" are not passed on, because each of those can carry words or be used to bother someone. Others only see points.
- From strangers you only see a wave, a high five or a cheer. Your own game drops the other gestures and faces (`plain()` in `public/net.js`), and the ready-made lines friends can say don't reach the shared mountain.
- Everybody goes there by choice. A friend who goes first can't take you along; you get a button to follow.
- Anyone can hide or report anyone in two taps. Both stop seeing each other at once, and blocks keep them apart from then on. The list of blocked people doesn't show who it was.
- Reports come in on the owner's reports page. Three different people's open reports, or a hold by the owner, keep someone out until the owner has looked.
- An open mountain remembers which account rode under which made-up name, so a report made after someone left still reaches the right person. It is forgotten a day after the mountain was last used.

## Before it is switched on

1. A lawyer checks it for players under 18: the age question, what is stored and for how long, and the texts below.
2. Someone looks at reports every day. A report sends the owner an email, at most one an hour.
3. The drafts in `docs/legal/` take the place of `public/terms.html` and `public/privacy.html`, with the lawyer's changes. Take the line "Draft" off `public/shared.html`. When its words change, change the version there and `RULES` in `src/entry.js` together: that asks every player and every parent again.
4. Elombe says yes in so many words.
5. Apply migration 0010. Add `"STRANGERS": "on"` to `vars` in `wrangler.jsonc`, with `STRANGERS_IN` and `STRANGERS_NOT` as the lawyer says, and deploy. The same switch opens riding with strangers on worlds players built. So before that, the rules (`public/shared.html` and the short list in `public/entry.js`), the email to parents and what the lawyer reads must say that it covers those worlds as well. Anything new that puts strangers together has to ask `missing()` from `src/entry.js` first. To close it again, take the line out and deploy.

## Known limits

- The age is what someone says it is. A child can lie about it, and a teen can give another email address of their own as a parent's.
- Someone who deletes their account and makes a new one starts again, also after a hold.
- A teen who turns 18 stays a teen here until they write to us.
- There is no button for the owner to delete someone's account yet.
- Three people working together can keep someone out until the owner looks.
- Two people who hid each other may see a computer rider in different places.
- No split screen there: everyone needs an account and a screen of their own.

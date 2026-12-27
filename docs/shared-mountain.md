# The shared mountain

Two groups of up to four ride one mountain together without knowing each other. Elombe chose this on December 27, 2026, on one condition: it stays off until Elombe and a lawyer say yes. While it is off, the server answers 404 and the game shows no button for it.

## What keeps it safe

- You need an account, and your sign-in has to have asked for your birthday month and year. That started on December 26, 2026, so an older sign-in has to sign in again. The birthday itself is never stored.
- The server makes up a name for everyone, such as "Frosty Falcon". A player's own name, tag, height and build are never sent.
- There is no chat. Names of tricks, ghosts, parks people built and "line up together" are not passed on, because each of those can carry words or be used to bother someone. Others only see points.
- Everybody goes there by choice. A friend who goes first can't take you along; you get a button to follow.
- Anyone can hide or report anyone in two taps. Both stop seeing each other at once, and blocks keep them apart from then on. The list of blocked people doesn't show who it was.
- Reports come in on the owner's reports page. Three different people's open reports, or a hold by the owner, keep someone out until the owner has looked.
- An open mountain remembers which account rode under which made-up name, so a report made after someone left still reaches the right person. It is forgotten a day after the mountain was last used.

## Before it is switched on

1. A lawyer checks it for players under 18: the age question, what is stored and for how long, and the texts below.
2. Someone looks at reports every day. A report sends the owner an email, at most one an hour.
3. `public/privacy.html` gets this line, once the lawyer agrees: "On the shared mountain, riders you don't know see a name we made up, your rider's look and where you ride. We keep which account had which made-up name until a day after that mountain was last used. If someone reports you, we keep the report."
4. Elombe says yes in so many words.
5. Add `"STRANGERS": "on"` to `vars` in `wrangler.jsonc` and deploy. The same switch opens riding with strangers on worlds players built. To close it again, take the line out and deploy.

## Known limits

- Someone put on hold while riding stays until they leave or lose their connection.
- Three people working together can keep someone out until the owner looks.
- Two people who hid each other may see a computer rider in different places.
- No split screen there: everyone needs an account and a screen of their own.

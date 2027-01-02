# Sharing, reviews and beta testers

Pause, Share (`public/sharing.js`). Three ways to bring a friend in: a link to a new game of their own, an online group with its link, or split screen. Below that a review, the beta testers and SWFT Studios.

- **Reviews** are stars and up to 600 letters, kept without a name or account (`game_reviews`). Sending again from the same device replaces the first one.
- **Beta testers** (`testers`) are players with an account who said yes: a box while signing in, not ticked unless they came from "Join the beta testers", or the switch on the Me tab. It counts once they have opened the sign-in email. Leaving is one press, and deleting the account takes them off.
- The front page asks for testers in `#beta`. Its button opens `/play#beta`: sign-in with the box ticked, or the switch on the Me tab for someone who is signed in. To see which post brought people, share the front page with `?utm_source=…&utm_campaign=beta#beta`; Google Analytics keeps the source and counts the press as `game_click` with the name `beta`.
- The owner reads both on `/review.html` and can copy the addresses. Nothing is emailed to the list by itself. Every email to it needs a way to stop and a postal address.
- Migration `0011_sharing.sql` goes on the live database **before** deploying, or signing in fails.

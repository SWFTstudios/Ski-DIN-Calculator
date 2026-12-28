# Helping out, and what money is worth

You arrive with nothing, so cash is slow. It comes from people, never from finishing a run.

- **Small cash** (`calls.js`, `contest.js`): a new trick pays $1 to $3 by how hard it is, once you have the sponsor. Marks pay $2, $5 and $10, a meet-up $5, Sal's job $25. Contest prizes are $4 to $60, and a third of that when you have already placed as well there.
- **The crowd** (`crowd` in `favors.js`): after a good landing, at most every 3.5 minutes, somebody throws you a dollar, bets you one, or buys you food. A bought meal is kept in `wallet.js` (`meals`) and used at the next stall.
- **Favors**: somebody at the bottom, or the Helping out page under Your phone, asks you to carry something, carry it without falling, or dig somebody out. Whoever waits stands beside the trail with a white pin. Stop within 8 m. `LOCALS` has one person with a small story in three parts on eleven mountains: food, then $6, then a piece of gear. `ASKS` is for everybody else, everywhere.
- **Jobs**: the snack stand and the lift line, 80 seconds each. They pay $5 to $14, take three hours of the game day, and are open again 12 minutes later.

`favorsui.js` draws it. `S.favors` keeps it. Nothing of this runs in contests, lessons, groups, split screen or act one.

## Days in the story

A step in `story.js` with `wait: {days, hour}` begins that many days on (`waiting`). Until then you ride, help out, or rest. The Story page can take you straight there. The film lap is two days on, the first bib one, and Thursday two.

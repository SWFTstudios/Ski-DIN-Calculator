# Ski patrol, closed trails and vending machines

Only while you ride alone (`alone()` in hub.js): not in a lesson, a contest, a race, online or in the builder.

| File | What it does |
| --- | --- |
| `patrol.js` | All rules and words, no screen: which trails close, fines, moods, the test, what the machines sell, the chase, where ropes go |
| `closed.js` | The one list of what is closed right now. Every map asks `closedWhy(id)` |
| `patrolview.js` | Ropes, signs, crossed poles and the patroller on the snow (`W.patrol`) |
| `patrolui.js` | Puts it together: the warning, the chase, the talk, the lodge, mopping, the machine, the menu page |

**Closed trails.** They change every six hours of game time (`SLOT`), about 1 in 20 trails, 1 to 7 per mountain, always the same ones for the same hours. A trail that you are on, or that a favor needs, stays open. Made-up mountains have none.

**Patrol routes.** Each closed trail has a patroller moving along its centreline. The game draws one nearby patroller at a time, giving priority to the closed trail you are on. They need 0.35 seconds of clear sight within 65 m to start a chase. Within 10 m they can notice you from any direction. Trees, obstacles and ridges can break sight.

**Getting away.** Patrol heads for the last place they saw you. If they see you again, the search timer resets. Stay hidden for 5 seconds or get more than 105 m away for 3 seconds to escape. A close stop requires clear sight and the rider on snow. Choosing to ride away after a stop gives you a 1.5 second head start.

**The fine** is about a third of your cash, more each time that day and more if you fled. Ways out: talk (once), land a trick, a drink, cash, or pay. Who stops you decides what works: easygoing, fair or strict. A gift works once a day per person.

**Losing your pass.** If you can't pay, or it is the fifth stop of the day, you go down to the lodge. Five of six right in the picture test gives the pass back and you keep your money. Failing or skipping means janitor duty: all your cash is gone and you owe the resort $40 to $120.

**Owing** lives in `wallet.js`: `owe()`, `owes()`, `repay()`. `earn()` pays the resort first and `spend()` refuses until it is paid. A mopping shift takes $20 off and two hours, and is always there, so nobody is ever stuck.

**Drinks** are root beer, cola, water and cocoa. No alcohol and no smoking anywhere, by Elombe's choice.

Add a patroller to `PATROL`, a reason to `WHY`, a question to `QUIZ` or something to sell to `GOODS`. Spoken lines need approval before they go live. Test: `node --test test/patrol.test.mjs`.

The rules follow the [responsibility code](https://nsaa.org/safety/) and [park etiquette](https://snowbrains.com/park-etiquette-9-tips-to-stay-safe-in-the-terrain-park).

# The score sheet of a park

`flow(course)` in `public/parkflow.js` works on any course: a park somebody built, the game's own parks, Foundry Hill. `public/scoresheet.js` draws it.
It shows in the builder (Score), when you open a park from a link, in the gallery and on a park's page under Mountain. Whole mountains built by players
get none, because they have many ways down.

## What it says

- **Flow, 0 to 100.** Does one feature lead you into the next with the speed you have? Five parts: leads to the next (35%), keeps your speed (25%), time to
  set up (15%), choice of lines (15%), variety (10%). If less than 70% of the way down is part of the line, the whole score drops.
- **Technical, 0 to 100.** How exact you have to be: little time between pieces, hops from rail to rail, changes of side, thin steel, no ramp to help you on.
- **Difficulty, Easy to Expert.** The hardest two pieces count most (metres to clear, height, kinks, length), then the rest, then how technical it is.
- **Top speed.** The fastest you get on the best line when you never stop.
- **Drop.** Metres from the top to the bottom.

## How it works

1. `stops()` lists every feature with where it takes you on and lets you go, and the speed you carry there. That is not the hill's own speed: riders slow
   down for rails (`paceFor`), and the next piece gets what they pick up again from there.
2. `link()` says how good it is to go from one to the next. Side by side, 1.2 to 2.4 m apart: hop across. 1 to 3.6 m of gap in line: jump it. Over the snow:
   under 0.45 s is rushed, 0.8 s is enough, over 4 s it stops feeling like one line, over 9 s it is a new start.
3. The best line is worked out from the bottom up. The pink ribbon in the builder is that line.

The times and distances were measured with a simulated rider in the game's physics. The weights and the level names are our own choice. The same rider sent
down the best line gets on all of the Steel Yard's, about three in four pieces of the ready-made street jam and about two in three of the Jib Line's. It
arrives within about 2 m/s of the speed the sheet expects. It is no judge of what feels good: people are.

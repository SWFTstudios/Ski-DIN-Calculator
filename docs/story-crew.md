# Your story crew

Pip, Moss, Juno and Tuck ride with you in single player once you have met them at the film lap in The Busted Phone (the goal `film`). Skis or snowboard, either career counts, and it is kept for good. The menu has them under Story, Your crew.

| File | What it does |
|---|---|
| `public/squad.js` | The rules, without a screen: met or not, what you changed on each, riding as one of them |
| `public/squadui.js` | The Your crew page, the note when they unlock, and telling the hill who comes along |
| `public/crowd.js` | `keepUp` holds their place near you, `rejoin` finds a spot out of sight, `PLACES` says who rides where |
| `public/world.js` | `squad(list)` dresses the first four riders, `crewOut` brings back whoever lost you |

## How it is kept
`S.crew` holds `met`, `told` and one entry for each rider you changed. While you ride as one of them (`S.as`), their sport, kit and colors sit in the rider's own fields, so the wardrobe and the ski or snowboard switch work on them. Yours wait in `S.self`. `own()` in hub.js is always you. The account always gets you as yourself.

## You are always yourself in
The story, contests, races, lessons, split screen and online groups. Starting one switches you back. The phone is quiet while you ride as one of the crew.

## On the hill
- They come on top of the crowd, also with the setting Nobody. Each has a switch of their own.
- They go as fast as it takes to stay near you, wait when you stop, and never steer you or slow you down.
- They throw their own tricks: `throwDown` in `crowd.js` picks and flies them the way contest riders do, from `mind(id, you)` in `squad.js`. Between jumps they hop a 180 now and then.
- How good they are follows you. At a rating of 60 Juno, Moss and Tuck are a little ahead of you and Pip a little behind. They grow slower than you do, so at 99 you are the best of the five. In Free Ride with everything unlocked they ride at their best.
- When you go down they stop, and wait until you ride again.
- During act one of the story they stay away, because nobody knows you yet.
- Nobody rides the streets of Foundry Hill or New York with you. Computer riders can't do stairs.
- They must stay the first four in the list: saved replays find riders by their place. A replay keeps the crew as they were (`crew` in the take).

To try it on a preview without playing the story, open `/play#try-crew`.

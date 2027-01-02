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
- How good they are follows you: 3 to 8 points above you from the start, and they grow with you. Near the top you pass them one by one, and at 99 you are the best of the five. In Free Ride with everything unlocked they ride at their best.
- When you go down they stop, and wait until you ride again.
- During act one of the story they stay away, because nobody knows you yet.
- Nobody rides the streets of Foundry Hill or New York with you. Computer riders can't do stairs.
- They must stay the first four in the list: saved replays find riders by their place. A replay keeps the crew as they were (`crew` in the take).

To try it on a preview without playing the story, open `/play#try-crew`.

## Where they ride

`public/convoy.js` gives each of them a place: ahead, beside or behind you, a few metres to the left or the right. Your line stays yours, on skis, boards and snowmobiles.

- Your line is the way you have been going. In turns it is as wide as you swing, and it ends about four seconds ahead of you. They stay off it, at least 2.6 m to the side, or 3.8 m on snowmobiles.
- They only change sides behind you, and come past you only once they are out to the side.
- If they would reach the spot where your ways meet just before you, they turn along with you or brake and let you go first.
- On a trail your turns fill from edge to edge, there is no room beside you: then they ride well ahead or stay behind.
- Nothing steers or slows you. If you turn into where one of them is riding, they get out of the way as well as they can.
- Over to the next mountain they come along, each where they were.
- On your snowmobile they all get one, by the same rules as yours ([snowmobiles](snowmobiles.md)), with a little more power so they can catch up. They look for a way without trees, people or cliffs several times a second.

`test/convoy.test.mjs` counts everybody who crosses your track within the 2.5 seconds before you get there.

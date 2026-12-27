# Body shape in straight airs, spins and plain skiing

Code: `public/form.js` (in the air), one line each in `public/freeride.js` (cruising) and `carry` in `public/steez.js` (landing with the chest up). Test: `test/form.test.mjs`.

## The shape
A coach teaches the first 360 as a T: arms out, legs straight, chest square to the horizon, eyes level with it, looking round over the shoulder.

| | Skis | Snowboard |
|---|---|---|
| Legs | long and together, never locked | softly bent |
| Chest | upright against the horizon, not against the skis | the same |
| Arms | out at the sides, just under shoulder height | the same, a little looser |
| Side you turn to | that arm slightly higher at first, head round over that shoulder | the same |
| Before the snow | about half a second out the knees soften and the hands come down and forward | the same |
| Past one full turn, turning fast | arms come in, then open again to slow down | the same |

Flips, corks, rails, the halfpipe, falls and small hops keep their own shapes. A grab takes over as the hand goes on.

## Where it comes from
Film, looked at frame by frame (watched only, nothing copied into the game):
- A ski coach's 360 lesson (Blake Marshall): tall, legs nearly straight, arms just below the shoulders, head leading.
- A mogul champion's 360 (Mikael Kingsbury): body and legs in one line, leading arm up at the shoulder, knees bend only at the landing.
- A slow motion backside 360 on a snowboard: arms wide, chest fairly upright, knees soft, arms low before landing.

Writing:
- US Sports Camps, how to land a 360: legs fully extended at the pop, arms out to both sides, eyes on the horizon, arms in to spin faster.
- Backcountry Access, 360 on skis: upper body upright, look for the landing over the shoulder, tighter arms turn faster.
- FIS judging handbook (August 2024): legs apart, bent knees and splayed skis are form breaks.

No written source describes the whole T held from lip to landing. Its parts are each supported, and both ski clips show it.

## Checking it
`/library#pop`, `#spin-360`, `#b-spin-360`, `#cruise`, from every side. Library spins now use only as much stick as the flight needs, so they come round over the whole flight.

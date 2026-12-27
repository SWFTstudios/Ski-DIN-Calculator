# Knuckles

A knuckle is a long, easy roll of snow with a steep drop behind it. You pop a little just before the edge and float low while the hill falls away.
Ride one on **Knuckle Hill** (`/play#ride`, then Mountain, or run id `knuckle`), or place one in the park builder (Snow, Knuckle).

## Riding it

| Do this | You get |
| --- | --- |
| Hold pop on the way up, let go just before the edge | A low, quiet float. A knuckle never punishes early or late, it only pays best when you are on time |
| Hold pop, push the stick forward or back, then to the side, let go | A nose or tail butter that keeps turning over the edge |
| Keep the stick forward or back in the air | The tips or tails stay down and scrape the snow |
| Press pop again in the air and hold it | Skis: a hand drag, laid back. Snowboard: both hands down, a tripod. Let go to stand up |
| Hold pop in the air, then move the left stick | Picks the hands. Skis: sideways for that hand, back for both hands behind you, forward for both in front. Snowboard: sideways for one hand, back for a layback |
| Stick to the side near the edge with pop held | Wind up against the turn, then let it unwind |

## Going over the end you pressed

A loaded nose or tail throws you. Keep pushing the stick all the way as you pop, and it decides what happens. There is no list to pick from: the names come from how you turned.

| At the pop, stick all the way | You get |
| --- | --- |
| Still into the end you loaded | Over that end. Off the nose a front flip, off the tail a backflip. After half a turn you land the other way round |
| Into it and to the side | The shoulder drops: a misty off the nose, a rodeo off the tail |
| The other way, away from the end you loaded | A cork, flatspin or backflip thrown out of the butter |
| Any of these, held on in the air | Round again, if there is room for it |
| Eased off, or no pop | It stays low, as before |

On a keyboard a held key counts as all the way. With both keys held you stay in the turning butter, so let go of the side key before you pop, and press it again just after for a misty or a rodeo. For a nose drag, let go as you pop and press again.

The flip is spread over the air you have, so a small knuckle turns slowly and a fast one leaves room for two. Advanced riding does not do that for you: hold on to stay small and turn fast, let go to open up.

### The nose butter front flip

Built from the timing of a trick first seen in a 2020 knuckle contest: about .6 seconds of press and 1.2 seconds of air.

1. Ride up, tips loaded, tails about 35 degrees up, chest folding, hands low in front.
2. Half a turn on the tips. Now you face up the hill and the skis stand on end.
3. Fold right over them, about 90 degrees at the hips, head and hands close to the snow. The tips leave last.
4. Upside down almost straight away, small, hands outside the shins.
5. Open early, still a little folded, and land backwards.

On skis: hold pop, stick forward, then to the side for the half turn, then all the way forward as you let go. Hold it there for the double.

## Tricks people do off a knuckle

From contest recaps, park clips and tutorials. "Yes" can be ridden now, "part" is close, "no" is not built.

| Family | Tricks | In the game |
| --- | --- | --- |
| Low spins | 180, 180 back to 180, zero spin, 360, 540, 720, one or both ways | Yes, except the 180 back the other way |
| Nose butters | 180 to 1260, the spin going on over the edge | Yes, as far as the air allows |
| Tail and switch butters | 360, 540, 720, 900, long ones carried right over | Yes |
| Butters into flips | Nose butter 180 to switch front flip, straight nose press front flip, tail butter to backflip, tail press to double front | Yes, except changing from tail press to front flip, which is part |
| Butters into off axis | Misty 540, 720, 900, rodeo 540, flatspin 540, cork 720, 900, double cork 1080 and up, double misty, bio | Yes. A bio is named as a misty or cork |
| Snowboard flips | Tamedog, wildcat, double backflip off the tail | Yes |
| Hand drags | One hand, both hands, front hands, hand drag 180, 360, 540 | Yes |
| Hand drag into a flip or cork | Drag, then double 900 | Part: the hand comes down after the pop, not before a flip |
| Nose and tail drags | Straight, or turning into 540 | Yes |
| Snowboard hands | Tripod, one-hand drag, layback | Yes |
| Taps and bounces | Touch the knuckle, bounce up into a spin or a second flip | No |
| Slides | Slide sideways off the edge and spin out, on one ski or two | No |
| Body slides | Lying back or on the shoulder over the edge, then up into a grab | No |
| Bring-back | Butter one way, spin back the other | Part: ease off, then spin the other way |
| Grabs | Any of them, held low | Yes |

## Building one

`{kind:'knuckle', s, x, ...KNUCKLES.M}` in a run's features (`public/course.js`). Fields, in metres unless said:
`h` height of the roll, `up` length of the way up, `roll` how far it takes to bend over, `fall` how steep the back of the roll is in degrees, `step` how much steeper the hill under the landing gets, also in degrees, `width`, `pace` the speed it is drawn for (m/s).
The camera, markers, sounds and computer riders know the kind already.

A mound (`{kind:'mound', s, x, h, r}`) of 1.6 metres or higher rolls over the same way. Around 8 to 10 m/s keeps you low enough for a hand; from 12 m/s it throws you well clear of the snow.

## The code

`public/huck.js` holds the rules, with no graphics. On the rider:

| Field | Meaning |
| --- | --- |
| `crest` | The knuckle or roller being ridden up |
| `huck` | Set while in the air off one |
| `trail` | Which end hangs down: 1 nose, -1 tail |
| `skim` | 0 to 1, how much that end is scraping |
| `hands` | 0 to 1, how far a hand is down |
| `handSide`, `handFront` | Which hand, + the left, and reaching in front (+) or thrown back (-) |
| `thrown` | Set while going over the end you pressed |
| `furl`, `pike` | 0 to 1, how rolled up, and how folded at the hips |
| `face` | 1 riding forwards, -1 backwards, so the stick's forward is always yours |
| `cork` | -1 to 1, tipped off axis to the inside of a turning butter |
| `lastHuck` | The last one, for judges: `{name, at, parts, points, butter, turned, float, high, drag, hand, skim, low, score, hit, error}`, or `{at, fell:true}` |

These, except `crest`, `huck`, `thrown`, `face` and `lastHuck`, go over the network and into ghosts, so they stay plain numbers.

Tests: `test/knuckle.test.mjs`. The moves: `/library`, Knuckle hucks. The shapes and timings come from watching contest and local park footage; no footage is in the game.

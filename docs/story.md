# Story

You come to Steez Mountain for one shot, miss it, and find a crew. The whole outline, with where it ends, is Elombe's doc "Story outline and characters". `public/story.js` holds the story and has no graphics, `public/storyui.js` shows it, and `test/story.test.mjs` rides it.

## Skills

Six skills go from 60 to 99: pop, spin, rails, butters, landing and style. They grow with what you land, and a new trick teaches more than one you have done before.

`knack(career)` turns them into shares of the real thing, from about .8 at 60 to exactly 1 at 99, and never more. The ride (`public/freeride.js`) reads them from `p.knack`. Without `p.knack`, which is everywhere outside the story, the ride is exactly Free Ride. A test covers both.

`p.feat` is the last thing you landed: `{kind, name, score, spun, flips, grab, air, off, centre, pipe}`. The story, or anything else that wants to know, reads it and never changes the ride.

## Adding a goal or a chapter

`CHAPTERS` is a list. A chapter with `steps` can be played, one without is on its way. A step has a name, what somebody says (`say`, `who`), a short opening scene (`lines`, shown once, when you stand still) and its `goals`. A goal has an `id` that is saved with the player, so don't rename it.

A goal on the snow has `run` and `met(x)`, and can have `at(feature)`, which puts a pin over the next jump or rail that is good for it. A goal off the snow has `has(o)` instead, about your sponsor, side challenges, people you met and contests (`storyFacts` in `hub.js`). It counts whether the story is on or not. Its button goes to `event` or `page`.

## Act one

`shot` is the opener. Its steps have `cut`: the scene starts by itself, even in the middle of a jump, and then you are back at the top. `direct()` in `storyui.js` runs it.

- A line is `[who, what, look]`. No `who` is the story telling, `card` is big words, and a list in place of words is something the player picks. Looks are in `callsui.js` (`LOOKS`).
- The last trick is a 360 or a flip off the Large table. After three runs without it a 180 is enough (`EASIER`). One second after you land, `catchEdge` in `freeride.js` takes you down. Nothing else calls it.
- `CALLS.gift()` then hands over the hat and the cracked phone. It is the same `crack` beat that Free Ride has, so a player gets it once. Sal covers up to `CREDIT` on a phone and takes it back from the first job.
- While act one is on, nobody texts or calls.
- A player who had started before act one was added has `past` set and carries on where they were. "Play act one" on the Story page starts it for anybody.

## The tour, and how long the story is

`tour` is the middle of the story. `stop()` makes one stop out of a place, its contests and a scene, and its scene plays before the first contest there. Today a stop is one or two contests. The aim is about four hours each: the local crew, two film spots, a mark to beat, a battle and one night with your own crew. The aim for the main story is about 61 hours per sport and 50 beside it. The last three acts are named but not written into the game.

## What to do next

`nextGoal(career, run)` picks the one thing to do now: a goal on this hill first, then the first one left. It shows in five places, and always the same one: on the Story page, in the box while you ride, as a pin on the hill, in the note when something is done, and in the bar at the bottom.

## Words

Every line is one whole sentence with who says it, `[who, text]`, in `story.js` or `calls.js` and nowhere else, so it can be translated and spoken. Scenes call `app.voice(who, text, {phone})`, with `phone` true in a call, and `app.voice()` to stop. No player names or changing numbers inside a spoken line.

## When the story is off

The story is on from "Start the story" until the player leaves it. `leave()` in `storyui.js` takes `p.knack` off again. It runs on lessons, split screen, groups, the park builder, any hill that isn't in `HOME`, and any ride picked from the Mountain menu. A new way to start a ride, such as contests, has to call `STORY?.leave()` too, unless the ride belongs to the story.

## Your phone, cash and side challenges

These go on in Free Ride as well as in the story, but never in lessons, split screen, groups or the park builder.

- `public/calls.js`: who texts and calls (`BEATS`), the side challenges (`DARES`) and the phones, with no graphics. A beat has a `when(c)`, and comes once. A text waits, a call rings, and a scene plays only at the bottom of the hill. Beats are at least 40 seconds apart and only come while you stand or roll out at the bottom.
- `public/callsui.js`: the phone that slides in, `lift(who)` to look at one conversation, the scenes and the two pages in the pause menu. The phone is drawn in `public/calls.css` for each model. `world.hang.phones()` and `world.hang.buyPhone(id)` are for the shop at the base.
- `public/wallet.js`: cash, energy and what you own, kept on the device. It is play money. The lodge uses the same file. Owned ids are `phone:<model>` and `gear:<id>`.
- The ride records `p.hold={end,time}` for every press on snow and `p.feat.slid` in metres for every slide.

Tests: `test/calls.test.mjs`.

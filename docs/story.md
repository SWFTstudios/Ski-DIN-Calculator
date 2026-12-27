# Story

You start as a local at Steez Mountain and land your way up. `public/story.js` holds the story and has no graphics, `public/storyui.js` shows it, and `test/story.test.mjs` rides it.

## Skills

Six skills go from 60 to 99: pop, spin, rails, butters, landing and style. They grow with what you land, and a new trick teaches more than one you have done before.

`knack(career)` turns them into shares of the real thing, from about .8 at 60 to exactly 1 at 99, and never more. The ride (`public/freeride.js`) reads them from `p.knack`. Without `p.knack`, which is everywhere outside the story, the ride is exactly Free Ride. A test covers both.

`p.feat` is the last thing you landed: `{kind, name, score, spun, flips, grab, air, off, centre, pipe}`. The story, or anything else that wants to know, reads it and never changes the ride.

## Adding a goal or a chapter

`CHAPTERS` is a list. A chapter with `steps` can be played, one without is on its way. A step has a name, what somebody says (`say`, `who`), a short opening scene (`lines`, shown once, when you stand still) and its `goals`. A goal has an `id` that is saved with the player, so don't rename it.

A goal on the snow has `run` and `met(x)`, and can have `at(feature)`, which puts a pin over the next jump or rail that is good for it. A goal off the snow has `has(o)` instead, about your sponsor, side challenges, people you met and contests (`storyFacts` in `hub.js`). It counts whether the story is on or not. Its button goes to `event` or `page`.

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

## Keeping progress
- The account swaps the rider's data for a new copy when it answers (`apply` in `hub.js`). `load()` in `storyui.js` and `swap()` in `callsui.js` move the career and the phone into that copy. Anything new that holds on to a piece of `S` has to do the same.
- `sessionStorage` remembers that you are in the story, so a page that loads again puts you back in it. Leaving the story clears it.

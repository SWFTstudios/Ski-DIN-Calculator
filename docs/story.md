# Story

You start as a local at Steez Mountain and land your way up. `public/story.js` holds the story and has no graphics, `public/storyui.js` shows it, and `test/story.test.mjs` rides it.

## Skills

Six skills go from 60 to 99: pop, spin, rails, butters, landing and style. They grow with what you land, and a new trick teaches more than one you have done before.

`knack(career)` turns them into shares of the real thing, from about .8 at 60 to exactly 1 at 99, and never more. The ride (`public/freeride.js`) reads them from `p.knack`. Without `p.knack`, which is everywhere outside the story, the ride is exactly Free Ride. A test covers both.

`p.feat` is the last thing you landed: `{kind, name, score, spun, flips, grab, air, off, centre, pipe}`. The story, or anything else that wants to know, reads it and never changes the ride.

## Adding a goal or a chapter

`CHAPTERS` is a list. A chapter with `steps` can be played, one without is listed under "Still to come". A step has a name, what somebody says (`say`, `who`) and its `goals`. A goal has an `id` that is saved with the player, so don't rename it.

## When the story is off

The story is on from "Start the story" until the player leaves it. `leave()` in `storyui.js` takes `p.knack` off again. It runs on lessons, split screen, groups, the park builder, any hill that isn't in `HOME`, and any ride picked from the Mountain menu. A new way to start a ride, such as contests, has to call `STORY?.leave()` too, unless the ride belongs to the story.

## Your phone, cash and side challenges

These go on in Free Ride as well as in the story, but never in lessons, split screen, groups or the park builder.

- `public/calls.js`: who texts and calls (`BEATS`), the side challenges (`DARES`) and the phones, with no graphics. A beat has a `when(c)`, and comes once. A text waits, a call rings, and a scene plays only at the bottom of the hill. Beats are at least 40 seconds apart and never come while you move.
- `public/callsui.js`: the card, the scenes and the two pages in the pause menu.
- `public/wallet.js`: cash, energy and what you own, kept on the device. It is play money. The lodge uses the same file. Owned ids are `phone:<model>` and `gear:<id>`.
- The ride records `p.hold={end,time}` for every press on snow and `p.feat.slid` in metres for every slide.

Tests: `test/calls.test.mjs`.

## Keeping progress
- The account swaps the rider's data for a new copy when it answers (`apply` in `hub.js`). `load()` in `storyui.js` and `swap()` in `callsui.js` move the career and the phone into that copy. Anything new that holds on to a piece of `S` has to do the same.
- `sessionStorage` remembers that you are in the story, so a page that loads again puts you back in it. Leaving the story clears it.

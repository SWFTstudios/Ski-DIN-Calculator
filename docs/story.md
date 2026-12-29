# Story

You come to Steez Mountain for one shot, miss it, and find a crew. The whole outline, with where it ends, is Elombe's doc "Story outline and characters". `public/story.js` holds the story and has no graphics, `public/storyui.js` shows it, and `test/story.test.mjs` rides it.

## Skills

Six skills go from 60 to 99: pop, spin, rails, butters, landing and style. Every landing pays XP, and the player chooses which skill to build with it on the page Your skills (`build`, `cost`). A new trick pays more than one you have done before, a perfect landing half as much again, a stumble less than half. Nothing grows by itself.

`knack.sure` is how big a trick you can land without squaring it up. `learning()` in `public/catch.js` turns it, the size of the trick and how far from square you were into a clean landing, a wobble, a stumble, or a fall. Under `PERFECT` it is always clean, whoever you are and whatever you threw. When riding help straightened the landing for you, what it had to make up counts too, so timing matters with every kind of help.

You start as somebody just getting into the park. A 180, a 360, one backflip or frontflip, basic grabs and 270s on and off a rail (anything up to `KNOWN`) never go wrong for lack of skill. From a 540 up you earn it. With riding help on, a 270 onto a rail is a tap that way in the air and then the same way again, held.

Free Ride has everything unlocked. With `S.earn` on (Your skills, In Free Ride, Earn my tricks) it goes by the skills too and pays XP.

`knack(career)` turns them into shares of the real thing, from about .8 at 60 to exactly 1 at 99, and never more. The ride (`public/freeride.js`) reads them from `p.knack`. Without `p.knack`, which is everywhere outside the story and Earn my tricks, the ride is exactly Free Ride. A test covers both.

`p.feat` is the last thing you landed: `{kind, name, score, spun, flips, grab, air, off, centre, pipe}`, with `perfect` and `shaky` where skills count. The story, or anything else that wants to know, reads it and never changes the ride.

## Adding a goal or a chapter

`CHAPTERS` is a list. A chapter with `steps` can be played, one without is on its way. A step has a name, what somebody says (`say`, `who`), a short opening scene (`lines`, shown once, when you stand still) and its `goals`. A goal has an `id` that is saved with the player, so don't rename it.

A goal on the snow has `run` and `met(x)`, and can have `at(feature)`, which puts a pin over the next jump or rail that is good for it. A goal off the snow has `has(o)` instead, about your sponsor, side challenges, people you met and contests (`storyFacts` in `hub.js`). It counts whether the story is on or not. Its button goes to `event` or `page`.

## Act one

`shot` is the opener, and Elombe's order is: ride around freely and learn the controls, somebody at the bottom asks "Are you entering the competition?", you say yes, and that is where the story begins. Run one is a run like any other. On run two the last jump goes wrong whatever you throw, you come fourth, and the phone breaks. `direct()` in `storyui.js` runs it.

- **Free roam** (`roam`) has no scenes. `invite` is what Pip asks at the bottom. In Free Ride `ask()` asks the same after two runs and three landings, and yes (`join`) goes straight to the competition. After "Not yet" Pip asks again three runs later. Nobody is asked who has act one behind them, on skis or on a board.
- **The competition** (`comp`, `JAM` in `contest.js`) is a real one: two runs, real scores, one rider at a time. `passed` makes you ride last on run two, after the three best of the others have beaten your first run. `between` is the scene before run two. `CONTEST.jam()` starts it, and nothing in it pays or counts for your bests. A page that loads again in the middle starts it over.
- **The last jump** is the Large table (`BIG`). Any landing there, or riding round it, gives you one second in which you have won. Then `catchEdge` in `freeride.js` takes you down. Nothing else calls it. Really crashing there goes straight to the scene (`picks.fell`). A fall further up is only a fall.
- On a preview address `play#try-jam` starts you one run away from the question.
- `CALLS.gift()` then hands over the hat and the cracked phone. It is the `crack` beat, so a player gets it once. In Free Ride the phone only breaks for somebody who started before act one was added. Sal covers up to `CREDIT` on a phone and takes it back from the first job.
- While act one is on, nobody texts or calls.
- A player who had started before act one was added has `past` set and carries on where they were. "Play act one" on the Story page starts the competition for anybody.

## Cutscenes

Every scene is a comic strip of black and white drawings. `public/ink.js` draws them from lines in code and `public/ink.css` moves them, so there is no picture to load. All 70 panels together are one 40 KB script.

- A line is `[who, what, panel, more]`. No `who` is the story telling, `card` is big words, and a list in place of words is something the player picks. The panel stays until another line changes it. `more` is `{when(c)}` for a line only some players hear, or `{save:'week1'}` for a pick that counts. Skip still stops at one of those.
- **A new panel:** add a line to `PANELS`. `person('pip',x,y,size,{pose,on:'ski',mouth})` draws anybody, `POSE` has the poses and `LOOK` what they wear. `group('shake',()=>{…})` moves what is inside. `node tools/inksheet.mjs out.png` prints them all on one page.
- `you` wears the headphones and is only for act one. After the crate it is `me`.
- **Colour later:** the drawings use `BLACK`, `PAPER` and the patterns in `LOOK`. Give somebody a colour there and every panel they are in has it.
- **3D or film later:** `draw()` in `callsui.js` is the only place that puts a panel on the screen. Look a panel's name up in a list of films or 3D scenes there first, and use the drawing for the rest and while it loads.

## The tour and the last acts

`tour` is the middle of the story. `stop()` makes one stop out of a place, its contests and a scene, and its scene plays before the first contest there.

`rock` (Two Dreams) is three weeks made with `week()`. Each asks: train or film. The answer is kept in `c.picks` (0 trains, 1 films) and decides the goal, through `if` on a goal, and which lines play in `tape`. `ender` ends with an `outro`, a last scene that opens the page for riding with friends. The game never says whether you won the world final.

All seven acts can be played to the end, but they are short. The aim is about 61 hours of main story per sport and 50 beside it. What is missing is mostly at each stop: a local crew to battle, film spots, marks to beat and a night with your own crew.

## What to do next

`nextGoal(career, run)` picks the one thing to do now: a goal on this hill first, then the first one left. It shows in five places, and always the same one: on the Story page, in the box while you ride, as a pin on the hill, in the note when something is done, and in the bar at the bottom.

## Words

Every line is one whole sentence with who says it, `[who, text]`, in `story.js` or `calls.js` and nowhere else, so it can be translated and spoken. Scenes call `app.voice(who, text, {phone})`, with `phone` true in a call, and `app.voice()` to stop. No player names or changing numbers inside a spoken line.

## When the story is off

The story is on from "Start the story" until the player leaves it. `leave()` in `storyui.js` takes `p.knack` off again. It runs on lessons, split screen, groups, the park builder, any hill that isn't in `HOME`, and any ride picked from the Mountain menu. A new way to start a ride, such as contests, has to call `STORY?.leave()` too, unless the ride belongs to the story.

## Your phone, cash and side challenges

These go on in Free Ride as well as in the story, but never in lessons, split screen, groups or the park builder.

- `public/calls.js`: who texts and calls (`BEATS`), the side challenges (`DARES`) and the phones, with no graphics. A beat has a `when(c,t)`, and comes once. A text waits, a call rings, and a scene plays only at the bottom of the hill (or wherever you stand, with `any`). Beats are at least 40 seconds apart.
- **Who has your number:** nobody, until your phone broke, the crew paid for a new one, and Pip put a number in it (`crack`, then `number`). `reach(c)` says whether texts can come.
- **Chats:** every person has one of their own. `in:'crew'` puts a text in the group chat First Chair, where each line is `[who, text]`. It opens with `added`, once Pip, Moss, Juno and Tuck have each written to you (`met`).
- **Which phone you have:** everybody starts with one, the Fennec 8 (`FIRST`). `crack` breaks the phone you carry and it is gone, out of your hand too. While it is broken only the two cheap ones can be bought (`BASIC`: Brickett 5 for $40, Snapjack for $75), and the $90 in the hat covers either. The others are for later, with cash you earn. The hand camera offers only phones you own (`mine()`), and picking one there makes it your phone. The film editor still offers every phone, as a look. On a preview address `play#try-broken` puts you one lap before the phone breaks.
- **While you ride,** a text is a small card at the top for five seconds, only over open snow and never less than three seconds before a jump or rail. If you leave it, the phone comes out at the next stop. Calls and scenes always wait for a stop.
- **Meet-ups:** a text with `meet` asks you to ride somewhere and do things: `run`, `place` and `steps`. Saying yes puts it in `c.plan`. The last step counts once the others are done. They come again, the one you had longest ago first. On time pays `ON_TIME`, late pays `TOO_LATE`.
- **Time:** `clock()` gives the game's `{day, hour, now}` or null (`gameTime()` in `hub.js`). `hours:[from, to]` keeps a text to part of the day, and `clock:true` makes it wait until there is a clock at all. Without one, everything else goes by what you did.
- `public/callsui.js`: the phone that slides in, `lift(who)` to look at one conversation, the scenes and the two pages in the pause menu. The phone is drawn in `public/calls.css` for each model. `world.hang.phones()` and `world.hang.buyPhone(id)` are for the shop at the base.
- `public/phonekit.js`: the five phones with their colors and chat styles, the cases, keychains and rings. Names and tunes are made up, never a real maker's. `c.kit` is what you picked, `paint()` turns it into CSS variables, and `public/phonekit.css` draws each phone and its way of showing a chat. A phone's key has to exist in `MODELS` in `cell.js` too, which is the same phone in your hand. Owned ids are `case:<id>` and `charm:<id>`.
- `public/phonesound.js`: rings, chimes, keys, the snap of a flip phone and the buzz, all made in code. It follows the volume of the game, and the phone's own switch: ring, buzz only or silent.
- **Calls:** you answer or decline, and a missed one waits in the chat with Call back. A line with a recording (`voices.js`) plays through a phone filter. Without one, `murmur` plays a voice without words behind the subtitles.
- `public/wallet.js`: cash, energy and what you own, kept on the device. It is play money. The lodge uses the same file. Owned ids are `phone:<model>` and `gear:<id>`.
- The ride records `p.hold={end,time}` for every press on snow and `p.feat.slid` in metres for every slide.

Tests: `test/calls.test.mjs`, `test/phonekit.test.mjs`.

## Keeping progress
- The account swaps the rider's data for a new copy when it answers (`apply` in `hub.js`). `load()` in `storyui.js` and `swap()` in `callsui.js` move the career and the phone into that copy. Anything new that holds on to a piece of `S` has to do the same.
- `sessionStorage` remembers that you are in the story, so a page that loads again puts you back in it. Leaving the story clears it.

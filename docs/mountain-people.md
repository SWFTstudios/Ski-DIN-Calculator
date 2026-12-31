# People who remember you

Everyone on the hill and at the base is solid, notices what you do and remembers it. It all happens on the player's own device. There is no server or background worker: what fades, and what friends tell each other, is worked out from the clock when the game opens. The memory is `steez-people` in local storage.

- `public/bump.js`: two bodies touching. `contact` says how hard, `takes` says what it does to somebody: a touch, a stagger or a fall. How much you can take follows the riding help. Knocks are physical. Nothing ever steers the player or the camera.
- `public/social.js`: the memory and the gauge, from "Not talking to you" to "Best friends". `did(id, what, {name, where, about})` is the only way in. Being cross fades by half every two days. Friends hear about it from each other (`buddies`), a little weaker. Nobody holds losing a contest against you.
- `public/snowball.js`: a snowball in the air: how to aim, how far off a throw goes, and what it hits.
- `public/chatter.js`: every line people say in a bubble. All written by hand. Elombe has to approve new lines, and lines are only translated after that.
- Bubbles are drawn by `crowdlife.js` and styled in `online.css`. White vanishes on snow, so they have a dark rim. Somebody out of the picture gets a bubble at the edge, on their side. Bubbles never cover each other, and somebody who is annoyed has a warm pink one.
- People are mostly quiet (`QUIET`, `LOUD` and `NEAR` at the top of `crowdlife.js`): small talk needs 20 seconds without any bubble and somebody within 7 m whom you can see, reactions from different people come at least 6 seconds apart, and only answers to what you do to somebody always show. At most two bubbles at once.
- The green ring (`.aim`) is on whoever your snowball would go to: the person nearest to the middle of where you look, up to 24 m away.
- Holding Throw keeps the ring on one person and steadies the throw, and the camera leans towards them only while you hold. Letting go throws. It works on foot and while riding, where new snowballs take longer to pack. Whoever is hit flinches on that side, and a rider slows a little.
- `public/crowdlife.js`: ties it together every frame: snaking, cutting somebody off, bumps, spray, tricks people saw, helping somebody up, greetings, "on your left", snowballs thrown back, and contest results.
- `public/peopleui.js`: Menu, Your phone, People you know. The gauges, the switches (solid people, bubbles, snowballs) and "Start over with everyone", which keeps all progress.

## What they want, and their number in your phone

- `public/needs.js`: four bars for everybody: Food, Warmth, Fun and Company. They go up and down by themselves, worked out from who it is and the clock, so nothing has to run or be stored. What you do for somebody (`GIVES`) fills a bar and wears off in 45 minutes (`steez-needs`). The lowest bar under `LOW` is what they want, shown in words on the talk card. Just the right thing brings you closer. A low bar never does any harm.
- `public/contacts.js`: whose number you have (`steez-contacts`), and every text they send, with three answers each (`TEXTS`). You can swap numbers with a friend, a sweetheart, or somebody who liked your sweet talk. They offer it themselves, or you find it under Do something. Hold on to the rule that you only pick answers: no typing.
- `callsui.js` shows them on the phone under the people of the story, who always write first. Nobody writes while the opening of the story runs, or while your phone is broken. At most one text every four minutes, and nobody writes twice before you answer.
- An answer marked `meet` means you said you would come by. For 40 minutes they look out for you, and come over when you stand still near them at their base (`LOOKOUT` in hangout.js).
- Both keys are in `KEYS` in `saves.js`, so a save brings them back. Starting over with everyone empties them.

## Rules

- Children play. Snowballs never hurt or knock anyone over, lines never insult, and nobody fights with their fists.
- Somebody only throws a snowball for a reason they can tell you, or for fun: a friend, or a joker. Ask, and they say what, and where it happened. Then you are even.
- Playing online, friends pass through each other, and the computer riders are strangers: what you did before stays at home and comes back when you ride alone.
- Friends online don't see your snowballs yet, and a controller throws them from the hands panel (left stick click, on foot).
- `makeCrowdLife` reads riders, it never reorders `bots`.

The speeds, the two days and every weight in the gauge are our own choices. `test/social.test.mjs` checks them. The bars and the times between texts are our own choices too, checked by `test/contacts.test.mjs`.
